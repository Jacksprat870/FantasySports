import { describe, expect, it } from "vitest";
import {
  LINEUP_SIZE,
  computeStandings,
  createInitialState,
  leagueReducer,
  lineupFP,
  playerFP,
  statLineFor,
} from "@/lib/league-state";

const mockOf = (s: ReturnType<typeof createInitialState>) => {
  const snap = s.snapshots.mock;
  if (!snap) throw new Error("mock snapshot missing");
  return snap;
};

describe("lineup builder", () => {
  it("allows at most 5 starters", () => {
    expect(LINEUP_SIZE).toBe(5);
    let state = { ...createInitialState(), userLineup: [] as string[] };
    for (const p of mockOf(state).players.slice(0, 7)) {
      state = leagueReducer(state, { type: "addToLineup", playerId: p.id });
    }
    expect(state.userLineup).toHaveLength(5);
  });

  it("lineup total updates when a starter is added", () => {
    let state = { ...createInitialState(), userLineup: [] as string[] };
    const snap = mockOf(state);
    const [a, b] = snap.players.map((p) => p.id) as [string, string];
    state = leagueReducer(state, { type: "addToLineup", playerId: a });
    state = leagueReducer(state, { type: "addToLineup", playerId: b });
    expect(lineupFP(snap, state.userLineup, 1)).toBe(playerFP(snap, a, 1) + playerFP(snap, b, 1));
  });
});

describe("adjusting stats", () => {
  it("adding a rebound adds 1.5 fantasy points and stats never go below 0", () => {
    let state = createInitialState();
    const id = mockOf(state).players.map((p) => p.id)[0] as string;
    const before = playerFP(mockOf(state), id, 1);
    state = leagueReducer(state, { type: "adjustStat", week: 1, playerId: id, key: "reb", delta: 1 });
    expect(playerFP(mockOf(state), id, 1)).toBe(before + 1.5);

    for (let i = 0; i < 100; i++) {
      state = leagueReducer(state, { type: "adjustStat", week: 1, playerId: id, key: "ast", delta: -1 });
    }
    expect(statLineFor(mockOf(state), id, 1).ast).toBe(0);
  });
});

describe("standings", () => {
  it("ranks teams by total fantasy points, highest first", () => {
    const state = createInitialState();
    const totals = computeStandings(mockOf(state), state.userLineup, "season").map((r) => r.total);
    expect(totals).toEqual([...totals].sort((x, y) => y - x));
    expect(computeStandings(mockOf(state), state.userLineup, "season")[0]?.rank).toBe(1);
  });
});
