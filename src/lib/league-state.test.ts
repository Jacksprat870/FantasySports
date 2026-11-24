import { describe, expect, it } from "vitest";
import { createMockSnapshot } from "@/data/mock-league";
import {
  LINEUP_SIZE,
  computeStandings,
  createInitialState,
  leagueReducer,
  lineupFP,
  playerFP,
  statLineFor,
  type LeagueState,
} from "@/lib/league-state";
import { snapshotFromCsv } from "@/lib/sheet";

const loaded = (source: "sheet" | "sample", snapshot = createMockSnapshot()): LeagueState =>
  leagueReducer(createInitialState(), {
    type: "loaded",
    result: { snapshot, source, error: null },
    at: 0,
  });
const snapOf = (s: LeagueState) => {
  if (!s.snapshot) throw new Error("snapshot missing");
  return s.snapshot;
};

describe("lineup builder", () => {
  it("allows at most 5 starters", () => {
    expect(LINEUP_SIZE).toBe(5);
    let state = loaded("sample");
    for (const p of snapOf(state).players.slice(0, 7)) {
      state = leagueReducer(state, { type: "addToLineup", playerId: p.id });
    }
    expect(state.userLineup).toHaveLength(5);
  });

  it("lineup total updates when a starter is added", () => {
    let state = loaded("sample");
    const snap = snapOf(state);
    const [a, b] = snap.players.map((p) => p.id) as [string, string];
    state = leagueReducer(state, { type: "addToLineup", playerId: a });
    state = leagueReducer(state, { type: "addToLineup", playerId: b });
    expect(lineupFP(snap, state.userLineup, 1)).toBe(playerFP(snap, a, 1) + playerFP(snap, b, 1));
  });

  it("saved starters missing from the sheet don't block new picks", () => {
    let state = loaded("sample");
    for (const p of snapOf(state).players.slice(0, 5)) {
      state = leagueReducer(state, { type: "addToLineup", playerId: p.id });
    }
    const sheet = snapshotFromCsv("Player,Team,Week,PTS,REB,AST\nQuane,Shigley,1,20,10,10\n");
    state = leagueReducer(state, { type: "loaded", result: { snapshot: sheet, source: "sheet", error: null }, at: 1 });
    state = leagueReducer(state, { type: "addToLineup", playerId: "p-quane" });
    expect(state.userLineup).toEqual(["p-quane"]);
  });
});

describe("adjusting stats", () => {
  it("adding a rebound to sample data adds 1.5 fantasy points and stats never go below 0", () => {
    let state = loaded("sample");
    const id = snapOf(state).players.map((p) => p.id)[0] as string;
    const before = playerFP(snapOf(state), id, 1);
    state = leagueReducer(state, { type: "adjustStat", week: 1, playerId: id, key: "reb", delta: 1 });
    expect(playerFP(snapOf(state), id, 1)).toBe(before + 1.5);

    for (let i = 0; i < 100; i++) {
      state = leagueReducer(state, { type: "adjustStat", week: 1, playerId: id, key: "ast", delta: -1 });
    }
    expect(statLineFor(snapOf(state), id, 1).ast).toBe(0);
  });

  it("Google Sheet numbers can't be changed in the app", () => {
    const state = loaded("sheet");
    const id = snapOf(state).players[0]?.id as string;
    const next = leagueReducer(state, { type: "adjustStat", week: 1, playerId: id, key: "pts", delta: 5 });
    expect(next).toBe(state);
  });
});

describe("standings", () => {
  it("ranks teams by total fantasy points, highest first", () => {
    const snap = createMockSnapshot();
    const lineup = snap.fantasyTeams.find((t) => t.isUser)?.lineup ?? [];
    const rows = computeStandings(snap, lineup, "season");
    const totals = rows.map((r) => r.total);
    expect(totals).toEqual([...totals].sort((x, y) => y - x));
    expect(rows[0]?.rank).toBe(1);
  });
});
