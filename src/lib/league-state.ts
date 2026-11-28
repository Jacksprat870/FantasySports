import { createMockSnapshot } from "@/data/mock-league";
import type { LoadResult } from "@/lib/data-source";
import type {
  DataSourceKind,
  FantasyTeam,
  LeagueSnapshot,
  Period,
} from "@/lib/league-types";
import {
  ZERO_LINE,
  fantasyPoints,
  sumStatLines,
  type StatKey,
  type StatLine,
} from "@/lib/scoring";

export const LINEUP_SIZE = 5;
export const SUB_SIZE = 2;

export interface SavedLineup {
  starters: string[];
  subs: string[];
}

export type PeriodLineups = Partial<Record<string, SavedLineup>>;

export interface LeagueState {
  /** null until the first load finishes. */
  snapshot: LeagueSnapshot | null;
  source: DataSourceKind | null;
  loading: boolean;
  /** Why the Google Sheet couldn't be used (only while showing sample data). */
  error: string | null;
  loadedAt: number | null;
  period: Period;
  userLineup: string[];
  userSubs: string[];
  periodLineups: PeriodLineups;
}

export interface SavedLeague {
  period?: Period;
  userLineup?: string[];
  userSubs?: string[];
  periodLineups?: PeriodLineups;
}

export type LeagueAction =
  | { type: "loadStart" }
  | { type: "loaded"; result: LoadResult; at: number }
  | { type: "setPeriod"; period: Period }
  | { type: "addToLineup"; playerId: string }
  | { type: "addToSubs"; playerId: string }
  /** Fills an open starter spot first, then a sub spot. */
  | { type: "addPlayer"; playerId: string }
  | { type: "removeFromLineup"; playerId: string }
  | { type: "swapPlayers"; sourceId: string; targetId: string }
  | { type: "clearLineup" }
  | { type: "adjustStat"; week: number; playerId: string; key: StatKey; delta: number }
  | { type: "resetSampleStats" }
  | { type: "hydrate"; saved: SavedLeague };

export function createInitialState(): LeagueState {
  return {
    snapshot: null,
    source: null,
    loading: true,
    error: null,
    loadedAt: null,
    period: "season",
    userLineup: [],
    userSubs: [],
    periodLineups: {},
  };
}

/** Keeps a chosen week if the data has it, otherwise jumps to the latest week. */
export function validPeriod(period: Period, snap: LeagueSnapshot | null): Period {
  if (!snap || period === "season" || snap.weeks.includes(period)) return period;
  return snap.weeks[snap.weeks.length - 1] ?? "season";
}

/** Starters that exist in the current data (a saved lineup may name players no longer listed). */
export function activeLineup(snap: LeagueSnapshot | null, lineup: string[]): string[] {
  if (!snap) return [];
  const ids = new Set(snap.players.map((p) => p.id));
  return lineup.filter((id) => ids.has(id)).slice(0, LINEUP_SIZE);
}

/** Subs that exist in the current data and aren't also starters. */
export function activeSubs(snap: LeagueSnapshot | null, lineup: string[], subs: string[]): string[] {
  const starters = new Set(activeLineup(snap, lineup));
  return activeLineup(snap, subs).filter((id) => !starters.has(id)).slice(0, SUB_SIZE);
}

export function leagueReducer(state: LeagueState, action: LeagueAction): LeagueState {
  if (action.type === "setPeriod") {
    const roster = state.periodLineups[String(action.period)] ??
      state.periodLineups["season"] ?? { starters: state.userLineup, subs: state.userSubs };
    return {
      ...state,
      period: action.period,
      userLineup: roster.starters,
      userSubs: roster.subs,
      periodLineups: {
        ...state.periodLineups,
        [String(state.period)]: { starters: state.userLineup, subs: state.userSubs },
        [String(action.period)]: roster,
      },
    };
  }

  const next = reduceCurrentLineup(state, action);
  if (next === state) return state;
  let periodLineups = action.type === "hydrate"
    ? { ...action.saved.periodLineups }
    : { ...state.periodLineups };
  const current = { starters: next.userLineup, subs: next.userSubs };
  // Migrate the former shared roster without losing any existing selections.
  periodLineups["season"] ??= current;
  if (action.type === "loaded" || action.type === "hydrate") {
    for (const week of next.snapshot?.weeks ?? []) {
      periodLineups[String(week)] ??= periodLineups["season"];
    }
    const roster = periodLineups[String(next.period)] ?? current;
    periodLineups[String(next.period)] = roster;
    return { ...next, userLineup: roster.starters, userSubs: roster.subs, periodLineups };
  }
  periodLineups[String(next.period)] = current;
  return { ...next, periodLineups };
}

/** Lineup edits operate on the selected period; the outer reducer saves that period only. */
function reduceCurrentLineup(state: LeagueState, action: LeagueAction): LeagueState {
  switch (action.type) {
    case "loadStart":
      return { ...state, loading: true };
    case "loaded": {
      const { snapshot, source, error } = action.result;
      return {
        ...state,
        snapshot,
        source,
        error,
        loading: false,
        loadedAt: action.at,
        period: validPeriod(state.period, snapshot),
      };
    }
    case "setPeriod":
      return { ...state, period: action.period };
    case "addToLineup": {
      if (!state.snapshot?.players.some((p) => p.id === action.playerId)) return state;
      const current = activeLineup(state.snapshot, state.userLineup);
      if (current.includes(action.playerId) || current.length >= LINEUP_SIZE) return state;
      return {
        ...state,
        userLineup: [...current, action.playerId],
        userSubs: state.userSubs.filter((id) => id !== action.playerId),
      };
    }
    case "addToSubs": {
      if (!state.snapshot?.players.some((p) => p.id === action.playerId)) return state;
      const starters = activeLineup(state.snapshot, state.userLineup);
      const subs = activeSubs(state.snapshot, state.userLineup, state.userSubs);
      if (starters.includes(action.playerId) || subs.includes(action.playerId)) return state;
      if (subs.length >= SUB_SIZE) return state;
      return { ...state, userLineup: starters, userSubs: [...subs, action.playerId] };
    }
    case "addPlayer": {
      const starters = activeLineup(state.snapshot, state.userLineup);
      return reduceCurrentLineup(state, {
        type: starters.length < LINEUP_SIZE ? "addToLineup" : "addToSubs",
        playerId: action.playerId,
      });
    }
    case "removeFromLineup":
      return {
        ...state,
        userLineup: state.userLineup.filter((id) => id !== action.playerId),
        userSubs: state.userSubs.filter((id) => id !== action.playerId),
      };
    case "swapPlayers": {
      if (!state.snapshot || action.sourceId === action.targetId) return state;
      const starters = activeLineup(state.snapshot, state.userLineup);
      const subs = activeSubs(state.snapshot, state.userLineup, state.userSubs);
      const players = [...starters, ...subs];
      const from = players.indexOf(action.sourceId);
      const to = players.indexOf(action.targetId);
      const source = players[from];
      const target = players[to];
      if (from < 0 || to < 0 || !source || !target) return state;
      players[from] = target;
      players[to] = source;
      return {
        ...state,
        userLineup: players.slice(0, LINEUP_SIZE),
        userSubs: players.slice(LINEUP_SIZE),
      };
    }
    case "clearLineup":
      return { ...state, userLineup: [], userSubs: [] };
    case "adjustStat": {
      // Sheet numbers are edited in the sheet itself; only backup sample data is adjustable here.
      const snap = state.snapshot;
      if (!snap || state.source !== "sample") return state;
      const current = snap.stats[action.week]?.[action.playerId] ?? ZERO_LINE;
      const next = { ...current, [action.key]: Math.max(0, current[action.key] + action.delta) };
      return {
        ...state,
        snapshot: {
          ...snap,
          stats: { ...snap.stats, [action.week]: { ...snap.stats[action.week], [action.playerId]: next } },
        },
      };
    }
    case "resetSampleStats":
      if (!state.snapshot || state.source !== "sample") return state;
      return { ...state, snapshot: { ...state.snapshot, stats: createMockSnapshot().stats } };
    case "hydrate": {
      const { saved } = action;
      return {
        ...state,
        period: validPeriod(saved.period ?? state.period, state.snapshot),
        userLineup: saved.userLineup ? saved.userLineup.slice(0, LINEUP_SIZE) : state.userLineup,
        userSubs: saved.userSubs ? saved.userSubs.slice(0, SUB_SIZE) : state.userSubs,
      };
    }
  }
}

// ---------- Derived values ----------

export function statLineFor(snap: LeagueSnapshot, playerId: string, period: Period): StatLine {
  if (period === "season") {
    return sumStatLines(snap.weeks.map((w) => snap.stats[w]?.[playerId] ?? ZERO_LINE));
  }
  return snap.stats[period]?.[playerId] ?? ZERO_LINE;
}

export function playerFP(snap: LeagueSnapshot, playerId: string, period: Period): number {
  return fantasyPoints(statLineFor(snap, playerId, period));
}

/** Projection = the player's average fantasy points per week so far. */
export function projectedFP(snap: LeagueSnapshot, playerId: string): number {
  if (snap.weeks.length === 0) return 0;
  return playerFP(snap, playerId, "season") / snap.weeks.length;
}

export function lineupStatLine(snap: LeagueSnapshot, lineup: string[], period: Period): StatLine {
  return sumStatLines(lineup.map((id) => statLineFor(snap, id, period)));
}

export function lineupFP(snap: LeagueSnapshot, lineup: string[], period: Period): number {
  return lineup.reduce((sum, id) => sum + playerFP(snap, id, period), 0);
}

export interface SubSwap {
  /** Starter who scored 0. */
  out: string;
  /** Sub whose points counted instead. */
  in: string;
}

/**
 * One week's team score with subs: each starter who scored 0 is covered by the next
 * sub (Sub 1, then Sub 2) who scored more than 0. Subs count for nothing otherwise.
 */
export function teamWeek(snap: LeagueSnapshot, starters: string[], subs: string[], week: number) {
  const fp = (id: string) => playerFP(snap, id, week);
  const benchLeft = subs.filter((id) => fp(id) > 0);
  const swaps: SubSwap[] = [];
  for (const id of starters) {
    if (fp(id) === 0 && benchLeft.length > 0) swaps.push({ out: id, in: benchLeft.shift() as string });
  }
  const total = starters.reduce((s, id) => s + fp(id), 0) + swaps.reduce((s, w) => s + fp(w.in), 0);
  return { total, swaps };
}

/** Team total with sub rules applied; the season is the sum of each week. */
export function teamFP(snap: LeagueSnapshot, starters: string[], subs: string[], period: Period): number {
  const weeks = period === "season" ? snap.weeks : [period];
  return weeks.reduce((s, w) => s + teamWeek(snap, starters, subs, w).total, 0);
}

/** Fantasy points each sub contributed in the period. */
export function subPointsFor(snap: LeagueSnapshot, starters: string[], subs: string[], period: Period) {
  const weeks = period === "season" ? snap.weeks : [period];
  const out = new Map<string, number>(subs.map((id) => [id, 0]));
  for (const w of weeks) {
    for (const s of teamWeek(snap, starters, subs, w).swaps) {
      out.set(s.in, (out.get(s.in) ?? 0) + playerFP(snap, s.in, w));
    }
  }
  return out;
}

export interface StandingRow {
  team: FantasyTeam;
  total: number;
  rank: number;
  behind: number;
}

export function computeStandings(
  snap: LeagueSnapshot,
  userLineup: string[],
  period: Period,
  userSubs: string[] = [],
): StandingRow[] {
  const rows = snap.fantasyTeams
    .map((t) =>
      t.isUser
        ? { ...t, lineup: activeLineup(snap, userLineup), subs: activeSubs(snap, userLineup, userSubs) }
        : t,
    )
    .map((team) => ({ team, total: teamFP(snap, team.lineup, team.subs ?? [], period) }))
    .sort((a, b) => b.total - a.total);
  const leader = rows[0]?.total ?? 0;
  return rows.map((r, i) => ({ ...r, rank: i + 1, behind: leader - r.total }));
}

export function periodLabel(period: Period): string {
  return period === "season" ? "Season" : `Week ${period}`;
}
