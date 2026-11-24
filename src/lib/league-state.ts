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
}

export interface SavedLeague {
  period?: Period;
  userLineup?: string[];
}

export type LeagueAction =
  | { type: "loadStart" }
  | { type: "loaded"; result: LoadResult; at: number }
  | { type: "setPeriod"; period: Period }
  | { type: "addToLineup"; playerId: string }
  | { type: "removeFromLineup"; playerId: string }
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

export function leagueReducer(state: LeagueState, action: LeagueAction): LeagueState {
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
      return { ...state, userLineup: [...current, action.playerId] };
    }
    case "removeFromLineup":
      return { ...state, userLineup: state.userLineup.filter((id) => id !== action.playerId) };
    case "clearLineup":
      return { ...state, userLineup: [] };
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
): StandingRow[] {
  const rows = snap.fantasyTeams
    .map((t) => (t.isUser ? { ...t, lineup: activeLineup(snap, userLineup) } : t))
    .map((team) => ({ team, total: lineupFP(snap, team.lineup, period) }))
    .sort((a, b) => b.total - a.total);
  const leader = rows[0]?.total ?? 0;
  return rows.map((r, i) => ({ ...r, rank: i + 1, behind: leader - r.total }));
}

export function periodLabel(period: Period): string {
  return period === "season" ? "Season" : `Week ${period}`;
}
