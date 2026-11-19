export type StatKey = "pts" | "reb" | "ast";
export type StatLine = Record<StatKey, number>;

export const ZERO_LINE: StatLine = { pts: 0, reb: 0, ast: 0 };

/** League scoring: Points ×1, Rebounds ×1.5, Assists ×2. */
export const MULTIPLIERS: Record<StatKey, number> = { pts: 1, reb: 1.5, ast: 2 };

export const SCORING_RULES: { key: StatKey; abbr: string; label: string; multiplier: number }[] = [
  { key: "pts", abbr: "PTS", label: "Points", multiplier: MULTIPLIERS.pts },
  { key: "reb", abbr: "REB", label: "Rebounds", multiplier: MULTIPLIERS.reb },
  { key: "ast", abbr: "AST", label: "Assists", multiplier: MULTIPLIERS.ast },
];

export function fantasyPoints(line: StatLine): number {
  return line.pts * MULTIPLIERS.pts + line.reb * MULTIPLIERS.reb + line.ast * MULTIPLIERS.ast;
}

export function scoreBreakdown(line: StatLine) {
  const parts = SCORING_RULES.map((rule) => ({
    ...rule,
    count: line[rule.key],
    points: line[rule.key] * rule.multiplier,
  }));
  return { parts, total: parts.reduce((sum, p) => sum + p.points, 0) };
}

export function sumStatLines(lines: StatLine[]): StatLine {
  return lines.reduce(
    (acc, l) => ({ pts: acc.pts + l.pts, reb: acc.reb + l.reb, ast: acc.ast + l.ast }),
    { ...ZERO_LINE },
  );
}

export function formatFP(value: number): string {
  return value.toFixed(1);
}

/** Short number: whole numbers stay whole, halves show one decimal. */
export function formatNum(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
