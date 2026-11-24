import type { Player, Position } from "@/lib/league-types";
import { formatNum, type StatLine } from "@/lib/scoring";
import { cn } from "@/lib/utils";

const POS_LABEL: Record<Position, string> = { G: "Guard", F: "Forward", C: "Center" };
export const positionLabel = (p: Position) => POS_LABEL[p];

export function PlayerAvatar({ player, className }: { player: Player; className?: string }) {
  const parts = player.name.split(" ");
  const initials = ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "")).toUpperCase();
  return (
    <div
      className={cn(
        "relative grid size-11 shrink-0 place-items-center rounded-full bg-secondary font-display text-base font-bold text-secondary-foreground",
        className,
      )}
    >
      {initials}
      {player.position && (
      <span className="absolute -bottom-0.5 -right-0.5 grid size-5 place-items-center rounded-full border-2 border-card bg-court text-[10px] font-bold text-court-foreground">
        {player.position}
      </span>
      )}
    </div>
  );
}

export function StatInline({ line, className }: { line: StatLine; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5 text-xs text-muted-foreground", className)}>
      <span>
        <b className="font-display text-sm font-bold text-stat-pts">{formatNum(line.pts)}</b> PTS
      </span>
      <span>
        <b className="font-display text-sm font-bold text-stat-reb">{formatNum(line.reb)}</b> REB
      </span>
      <span>
        <b className="font-display text-sm font-bold text-stat-ast">{formatNum(line.ast)}</b> AST
      </span>
    </div>
  );
}

export function FormulaInline({ line }: { line: StatLine }) {
  return (
    <span className="font-display text-xs font-semibold tracking-wide text-muted-foreground">
      <span className="text-stat-pts">{formatNum(line.pts)}</span>
      {" + "}
      <span className="text-stat-reb">{formatNum(line.reb * 1.5)}</span>
      {" + "}
      <span className="text-stat-ast">{formatNum(line.ast * 2)}</span>
    </span>
  );
}
