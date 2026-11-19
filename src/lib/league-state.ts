import { createMockSnapshot } from "@/data/mock-league";
import type {
  DataMode,
  FantasyTeam,
  LeagueSnapshot,
  Period,
  SourceStatus,
  WeeklyStats,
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
  mode: DataMode;
  snapshots: Record<DataMode, LeagueSnapshot | null>;
  status: Record<DataMode, SourceStatus>;
  period: Period;
  userLineup: string[];
}

export interface SavedLeague {
  mode?: DataMode;
  period?: Period;
  userLineup?: string[];
  mockStats?: WeeklyStats | undefined;
}

export type LeagueAction =
  | { type: "setMode"; mode: DataMode }
  | { type: "loadStart"; mode: DataMode }
  | { type: "loaded"; mode: DataMode; snapshot: LeagueSnapshot; status: SourceStatus }
  | { type: "setPeriod"; period: Period }
  | { type: "addToLineup"; playerId: string }
  | { type: "removeFromLineup"; playerId: string }
  | { type: "clearLineup" }
  | { type: "adjustStat"; week: number; playerId: string; key: StatKey; delta: number }
  | { type: "resetMockStats" }
  | { type: "hydrate"; saved: SavedLeague };

export function createInitialState(): LeagueState {
  const mock = createMockSnapshot();
  const user = mock.fantasyTeams.find((t) => t.isUser);
  return {
    mode: "mock",
    snapshots: { mock, live: null },
    status: { mock: "ready", live: "idle" },
    period: mock.weeks[mock.weeks.length - 1] ?? "season",
    userLineup: user ? [...user.lineup] : [],
  };
}

function withActiveSnapshot(
  state: LeagueState,
  update: (s: LeagueSnapshot) => LeagueSnapshot,
): LeagueState {
  const snap = state.snapshots[state.mode];
  if (!snap) return state;
  return { ...state, snapshots: { ...state.snapshots, [state.mode]: update(snap) } };
}

export function leagueReducer(state: LeagueState, action: LeagueAction): LeagueState {
  switch (action.type) {
    case "setMode":
      return { ...state, mode: action.mode };
    case "loadStart":
      return { ...state, status: { ...state.status, [action.mode]: "loading" } };
    case "loaded":
      return {
        ...state,
        snapshots: { ...state.snapshots, [action.mode]: action.snapshot },
        status: { ...state.status, [action.mode]: action.status },
      };
    case "setPeriod":
      return { ...state, period: action.period };
    case "addToLineup":
      if (state.userLineup.includes(action.playerId)) return state;
      if (state.userLineup.length >= LINEUP_SIZE) return state;
      return { ...state, userLineup: [...state.userLineup, action.playerId] };
    case "removeFromLineup":
      return { ...state, userLineup: state.userLineup.filter((id) => id !== action.playerId) };
    case "clearLineup":
      return { ...state, userLineup: [] };
    case "adjustStat":
      return withActiveSnapshot(state, (snap) => {
        const current = snap.stats[action.week]?.[action.playerId] ?? ZERO_LINE;
        const next = { ...current, [action.key]: Math.max(0, current[action.key] + action.delta) };
        return {
          ...snap,
          stats: {
            ...snap.stats,
            [action.week]: { ...snap.stats[action.week], [action.playerId]: next },
          },
        };
      });
    case "resetMockStats": {
      const fresh = createMockSnapshot();
      const mock = state.snapshots.mock;
      return {
        ...state,
        snapshots: { ...state.snapshots, mock: mock ? { ...mock, stats: fresh.stats } : fresh },
      };
    }
    case "hydrate": {
      const { saved } = action;
      const mock = state.snapshots.mock;
      return {
        ...state,
        mode: saved.mode ?? state.mode,
        period: saved.period ?? state.period,
        userLineup: saved.userLineup ? saved.userLineup.slice(0, LINEUP_SIZE) : state.userLineup,
        snapshots:
          saved.mockStats && mock
            ? { ...state.snapshots, mock: { ...mock, stats: saved.mockStats } }
            : state.snapshots,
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
    .map((t) => (t.isUser ? { ...t, lineup: userLineup } : t))
    .map((team) => ({ team, total: lineupFP(snap, team.lineup, period) }))
    .sort((a, b) => b.total - a.total);
  const leader = rows[0]?.total ?? 0;
  return rows.map((r, i) => ({ ...r, rank: i + 1, behind: leader - r.total }));
}

export function periodLabel(period: Period): string {
  return period === "season" ? "Season" : `Week ${period}`;
}
