import { Minus, Plus } from "lucide-react";

import { formatFP, formatNum, scoreBreakdown, type StatKey, type StatLine } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import { STAT_BG, STAT_TEXT } from "./scoring-rules";

interface Props {
  line: StatLine;
  /** When provided, each stat gets − / + buttons. */
  onAdjust?: ((key: StatKey, delta: number) => void) | undefined;
  className?: string;
}

export function ScoreBreakdown({ line, onAdjust, className }: Props) {
  const { parts, total } = scoreBreakdown(line);
  return (
    <div className={cn("overflow-hidden rounded-2xl border bg-card", className)}>
      {parts.map((p) => (
        <div key={p.key} className="flex items-center gap-3 border-b px-4 py-3">
          <span className={cn("h-8 w-1 rounded-full", STAT_BG[p.key])} />
          <div className="min-w-0 flex-1">
            <div className={cn("text-xs font-bold tracking-widest", STAT_TEXT[p.key])}>{p.abbr}</div>
            <div className="text-sm text-muted-foreground">{p.label}</div>
          </div>
          <div className="flex items-center gap-1.5">
            {onAdjust && (
              <button
                type="button"
                aria-label={`Remove one ${p.label.toLowerCase().slice(0, -1)}`}
                onClick={() => onAdjust(p.key, -1)}
                disabled={p.count <= 0}
                className="grid size-8 place-items-center rounded-full bg-secondary text-secondary-foreground transition active:scale-90 disabled:opacity-40"
              >
                <Minus className="size-4" />
              </button>
            )}
            <span className="num w-9 text-center text-2xl">{formatNum(p.count)}</span>
            {onAdjust && (
              <button
                type="button"
                aria-label={`Add one ${p.label.toLowerCase().slice(0, -1)}`}
                onClick={() => onAdjust(p.key, 1)}
                className="grid size-8 place-items-center rounded-full bg-secondary text-secondary-foreground transition active:scale-90"
              >
                <Plus className="size-4" />
              </button>
            )}
          </div>
          <div className="w-24 text-right">
            <div className="text-xs text-muted-foreground">× {p.multiplier}</div>
            <div className="num text-xl">= {formatNum(p.points)}</div>
          </div>
        </div>
      ))}
      <div className="flex items-center justify-between bg-court px-4 py-3 text-court-foreground">
        <span className="text-xs font-bold uppercase tracking-widest opacity-80">Fantasy points</span>
        <span key={total} className="num animate-pop text-3xl">
          {formatFP(total)}
        </span>
      </div>
    </div>
  );
}
