import { describe, expect, it } from "vitest";
import { fantasyPoints, scoreBreakdown, MULTIPLIERS } from "@/lib/scoring";

describe("scoring rules", () => {
  it("a point is worth 1", () => {
    expect(MULTIPLIERS.pts).toBe(1);
    expect(fantasyPoints({ pts: 1, reb: 0, ast: 0 })).toBe(1);
  });

  it("a rebound is worth 1.5", () => {
    expect(MULTIPLIERS.reb).toBe(1.5);
    expect(fantasyPoints({ pts: 0, reb: 1, ast: 0 })).toBe(1.5);
  });

  it("an assist is worth 2", () => {
    expect(MULTIPLIERS.ast).toBe(2);
    expect(fantasyPoints({ pts: 0, reb: 0, ast: 1 })).toBe(2);
  });

  it("totals PTS*1 + REB*1.5 + AST*2", () => {
    // 20 + 10.5 + 8
    expect(fantasyPoints({ pts: 20, reb: 7, ast: 4 })).toBe(38.5);
    expect(scoreBreakdown({ pts: 20, reb: 7, ast: 4 }).total).toBe(38.5);
  });
});
