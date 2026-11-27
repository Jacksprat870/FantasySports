import { Check, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useLeague } from "@/lib/league-context";
import { LINEUP_SIZE, SUB_SIZE, periodLabel, playerFP, statLineFor } from "@/lib/league-state";
import { formatFP } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import { PlayerAvatar, positionLabel } from "./player-bits";
import { ScoreBreakdown } from "./score-breakdown";

export function PlayerDrawer({
  playerId,
  onClose,
}: {
  playerId: string | null;
  onClose: () => void;
}) {
  const { state, dispatch, snapshot, lineup, subs, playerById, teamById } = useLeague();
  const player = playerId ? playerById.get(playerId) : undefined;
  const period = state.period;
  const editable = state.source === "sample" && period !== "season";

  return (
    <Drawer open={!!player} onOpenChange={(o) => !o && onClose()} shouldScaleBackground={false}>
      <DrawerContent className="mx-auto max-h-[92vh] max-w-md">
        {player && (
          <div className="overflow-y-auto px-4 pb-6">
            <DrawerHeader className="flex items-center gap-3 px-0 text-left">
              <PlayerAvatar player={player} className="size-14 text-lg" />
              <div className="min-w-0">
                <DrawerTitle className="font-display text-2xl font-extrabold uppercase leading-tight">
                  {player.name}
                </DrawerTitle>
                <DrawerDescription>
                  {[
                    player.number !== undefined ? `#${player.number}` : null,
                    player.position ? positionLabel(player.position) : null,
                    teamById.get(player.teamId)?.name,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </DrawerDescription>
              </div>
            </DrawerHeader>

            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Scoring breakdown · {periodLabel(period)}
              </h3>
              {editable && (
                <span className="text-xs text-muted-foreground">Tap − / + to adjust</span>
              )}
            </div>
            <ScoreBreakdown
              line={statLineFor(snapshot, player.id, period)}
              onAdjust={
                !editable
                  ? undefined
                  : (key, delta) =>
                      dispatch({ type: "adjustStat", week: period, playerId: player.id, key, delta })
              }
            />
            {state.source === "sheet" ? (
              <p className="mt-2 text-xs text-muted-foreground">
                These numbers come from your Google Sheet. Edit the sheet, then tap Refresh Stats.
              </p>
            ) : (
              period === "season" && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Pick a single week at the top to adjust sample stats.
                </p>
              )
            )}

            <h3 className="mb-2 mt-5 text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Week by week
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {snapshot.weeks.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => dispatch({ type: "setPeriod", period: w })}
                  className={cn(
                    "rounded-xl border bg-card px-2 py-2 text-center transition",
                    period === w && "border-primary bg-accent",
                  )}
                >
                  <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    Wk {w}
                  </div>
                  <div className="num text-lg">{formatFP(playerFP(snapshot, player.id, w))}</div>
                </button>
              ))}
            </div>

            <LineupToggle playerId={player.id} lineup={lineup} subs={subs} />
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}

function LineupToggle({ playerId, lineup, subs }: { playerId: string; lineup: string[]; subs: string[] }) {
  const { dispatch } = useLeague();
  const where = lineup.includes(playerId) ? "starter" : subs.includes(playerId) ? "sub" : null;
  const startersFull = lineup.length >= LINEUP_SIZE;
  const subsFull = subs.length >= SUB_SIZE;
  if (where) {
    return (
      <Button
        variant="outline"
        size="lg"
        className="mt-5 w-full"
        onClick={() => dispatch({ type: "removeFromLineup", playerId })}
      >
        <Check />
        {where === "starter" ? "Starter · tap to remove" : "Sub · tap to remove"}
      </Button>
    );
  }
  return (
    <div className="mt-5 grid grid-cols-2 gap-2">
      <Button
        variant="hero"
        size="lg"
        disabled={startersFull}
        onClick={() => dispatch({ type: "addToLineup", playerId })}
      >
        <Plus />
        {startersFull ? "Starters full" : "Add as starter"}
      </Button>
      <Button
        variant="outline"
        size="lg"
        disabled={subsFull}
        onClick={() => dispatch({ type: "addToSubs", playerId })}
      >
        <Plus />
        {subsFull ? "Subs full" : "Add as sub"}
      </Button>
    </div>
  );
}
