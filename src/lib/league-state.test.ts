import { describe, expect, it } from "vitest";
import { createMockSnapshot } from "@/data/mock-league";
import {
  LINEUP_SIZE,
  SUB_SIZE,
  teamFP,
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

  it("dragging one starter onto another swaps their positions", () => {
    let state = loaded("sample");
    const ids = snapOf(state).players.slice(0, 5).map((p) => p.id);
    for (const playerId of ids) state = leagueReducer(state, { type: "addToLineup", playerId });
    state = leagueReducer(state, { type: "swapPlayers", sourceId: ids[0] as string, targetId: ids[4] as string });
    expect(state.userLineup).toEqual([ids[4], ids[1], ids[2], ids[3], ids[0]]);
  });

  it("dragging a starter onto a sub swaps their spots", () => {
    let state = loaded("sample");
    const ids = snapOf(state).players.slice(0, 7).map((p) => p.id);
    for (const playerId of ids) state = leagueReducer(state, { type: "addPlayer", playerId });
    state = leagueReducer(state, { type: "swapPlayers", sourceId: ids[1] as string, targetId: ids[6] as string });
    expect(state.userLineup).toEqual([ids[0], ids[6], ids[2], ids[3], ids[4]]);
    expect(state.userSubs).toEqual([ids[5], ids[1]]);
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

describe("subs", () => {
  const csv =
    "Player,Team,Week,PTS,REB,AST\n" +
    ["A", "B", "C", "D", "E"].map((n) => `${n},T,1,10,0,0`).join("\n") +
    "\nS1,T,1,4,0,0\nS2,T,1,6,0,0\nZ,T,1,0,0,0\n";
  const snap = snapshotFromCsv(csv);
  const id = (n: string) => snap.players.find((p) => p.name === n)?.id as string;
  const subs = [id("S1"), id("S2")];

  it("subs count for nothing when all 5 starters score", () => {
    const starters = ["A", "B", "C", "D", "E"].map(id);
    expect(teamFP(snap, starters, subs, 1)).toBe(50);
  });

  it("Sub 1 replaces a starter who scored 0", () => {
    const starters = ["A", "B", "C", "D", "Z"].map(id);
    expect(teamFP(snap, starters, subs, 1)).toBe(44);
  });

  it("both subs count when two starters score 0, in order", () => {
    const starters = ["A", "B", "C", "Z", "Z"].map(id);
    // duplicate zero ids stand in for two absent starters
    expect(teamFP(snap, starters, subs, 1)).toBe(40);
  });

  it("a team can hold 5 starters and 2 subs, no more", () => {
    let state = leagueReducer(createInitialState(), {
      type: "loaded",
      result: { snapshot: snap, source: "sheet", error: null },
      at: 0,
    });
    for (const p of snap.players) state = leagueReducer(state, { type: "addPlayer", playerId: p.id });
    expect(state.userLineup).toHaveLength(5);
    expect(state.userSubs).toHaveLength(SUB_SIZE);
    expect(SUB_SIZE).toBe(2);
  });
});
