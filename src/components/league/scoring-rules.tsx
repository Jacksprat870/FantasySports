import { SCORING_RULES, type StatKey } from "@/lib/scoring";
import { cn } from "@/lib/utils";

export const STAT_TEXT: Record<StatKey, string> = {
  pts: "text-stat-pts",
  reb: "text-stat-reb",
  ast: "text-stat-ast",
};
export const STAT_BG: Record<StatKey, string> = {
  pts: "bg-stat-pts",
  reb: "bg-stat-reb",
  ast: "bg-stat-ast",
};
export const STAT_SOFT: Record<StatKey, string> = {
  pts: "bg-stat-pts/12",
  reb: "bg-stat-reb/12",
  ast: "bg-stat-ast/12",
};

export function ScoringRulesCard({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-3", className)}>
      <div className="grid grid-cols-3 gap-2">
        {SCORING_RULES.map((rule) => (
          <div
            key={rule.key}
            className={cn("rounded-2xl p-3 text-center", STAT_SOFT[rule.key])}
          >
            <div className={cn("text-xs font-bold tracking-widest", STAT_TEXT[rule.key])}>
              {rule.abbr}
            </div>
            <div className="num mt-1 text-4xl leading-none text-foreground">
              {rule.multiplier}
            </div>
            <div className="mt-1 text-xs font-medium text-muted-foreground">
              per {rule.label.slice(0, -1).toLowerCase()}
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-secondary px-4 py-3 text-center font-display text-base font-bold tracking-wide">
        FPTS = <span className="text-stat-pts">PTS × 1</span> +{" "}
        <span className="text-stat-reb">REB × 1.5</span> +{" "}
        <span className="text-stat-ast">AST × 2</span>
      </div>
    </div>
  );
}
