import { describe, expect, it } from "vitest";
import { loadLeague } from "@/lib/data-source";
import { playerFP } from "@/lib/league-state";
import { parseCsv, snapshotFromCsv } from "@/lib/sheet";

const CSV = [
  "Player,Team,Week,PTS,Reb,AST",
  "Quane,Shigley,1,20,10,10",
  "Chris,Wakley,1,10,15,10",
  "Quane,Shigley,2,8,4,1",
].join("\r\n");

describe("Google Sheet CSV", () => {
  it("scores each row as PTS×1 + REB×1.5 + AST×2", () => {
    const snap = snapshotFromCsv(CSV);
    expect(playerFP(snap, "p-quane", 1)).toBe(55); // 20 + 15 + 20
    expect(playerFP(snap, "p-chris", 1)).toBe(52.5); // 10 + 22.5 + 20
  });

  it("groups rows by week and adds weeks up for the season", () => {
    const snap = snapshotFromCsv(CSV);
    expect(snap.weeks).toEqual([1, 2]);
    expect(snap.stats[2]?.["p-chris"]).toBeUndefined();
    expect(playerFP(snap, "p-quane", "season")).toBe(55 + 16); // wk2: 8 + 6 + 2
  });

  it("handles quoted names with commas", () => {
    expect(parseCsv('Player,Team\n"Reed, Marcus",Ballers')).toEqual([
      ["Player", "Team"],
      ["Reed, Marcus", "Ballers"],
    ]);
  });

  it("rejects a sheet missing a required column", () => {
    expect(() => snapshotFromCsv("Player,Team,Week,PTS,REB\nA,B,1,2,3")).toThrow(/AST/);
  });
});

describe("loading league data", () => {
  it("uses the Google Sheet when it loads", async () => {
    const result = await loadLeague(async () => new Response(CSV, { status: 200 }));
    expect(result.source).toBe("sheet");
    expect(result.snapshot.players.map((p) => p.name)).toEqual(["Chris", "Quane"]);
  });

  it("falls back to sample data only when the sheet fails", async () => {
    const result = await loadLeague(async () => new Response("nope", { status: 500 }));
    expect(result.source).toBe("sample");
    expect(result.snapshot.players.length).toBeGreaterThan(0);
    expect(result.error).toMatch(/500/);
  });
});
