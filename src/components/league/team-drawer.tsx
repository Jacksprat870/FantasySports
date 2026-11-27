import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useLeague } from "@/lib/league-context";
import { lineupStatLine, periodLabel, playerFP, statLineFor, subPointsFor, type StandingRow } from "@/lib/league-state";
import { formatFP } from "@/lib/scoring";
import { FormulaInline, PlayerAvatar, StatInline } from "./player-bits";

export function TeamDrawer({ row, onClose }: { row: StandingRow | null; onClose: () => void }) {
  const { state, snapshot, playerById, teamById } = useLeague();
  const period = state.period;
  const lineup = row?.team.lineup ?? [];
  const subs = row?.team.subs ?? [];
  const subPts = subPointsFor(snapshot, lineup, subs, period);

  return (
    <Drawer open={!!row} onOpenChange={(o) => !o && onClose()} shouldScaleBackground={false}>
      <DrawerContent className="mx-auto max-h-[92vh] max-w-md">
        {row && (
          <div className="overflow-y-auto px-4 pb-6">
            <DrawerHeader className="px-0 text-left">
              <div className="text-xs font-bold uppercase tracking-widest text-primary">
                #{row.rank} · {periodLabel(period)}
              </div>
              <DrawerTitle className="font-display text-3xl font-extrabold uppercase leading-none">
                {row.team.name}
              </DrawerTitle>
              <DrawerDescription>Managed by {row.team.owner}</DrawerDescription>
            </DrawerHeader>

            <div className="court-surface mb-4 overflow-hidden rounded-2xl p-4">
              <div className="text-xs font-bold uppercase tracking-widest opacity-70">Team total</div>
              <div className="num text-5xl leading-none">{formatFP(row.total)}</div>
              <StatInline
                line={lineupStatLine(snapshot, lineup, period)}
                className="mt-2 text-court-foreground/70"
              />
            </div>

            {lineup.length === 0 ? (
              <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                No starters picked yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {lineup.map((id) => {
                  const p = playerById.get(id);
                  if (!p) return null;
                  const line = statLineFor(snapshot, id, period);
                  return (
                    <li key={id} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
                      <PlayerAvatar player={p} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{p.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {teamById.get(p.teamId)?.short} · <FormulaInline line={line} />
                        </div>
                      </div>
                      <div className="num text-2xl">{formatFP(playerFP(snapshot, id, period))}</div>
                    </li>
                  );
                })}
              </ul>
            )}

            {subs.length > 0 && (
              <>
                <h3 className="mb-2 mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  Subs · count only when a starter scores 0
                </h3>
                <ul className="space-y-2">
                  {subs.map((id, i) => {
                    const p = playerById.get(id);
                    if (!p) return null;
                    const counted = subPts.get(id) ?? 0;
                    return (
                      <li key={id} className="flex items-center gap-3 rounded-2xl border bg-card/70 p-3">
                        <PlayerAvatar player={p} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold">
                            <span className="mr-1 text-xs font-bold text-primary">S{i + 1}</span>
                            {p.name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatFP(playerFP(snapshot, id, period))} scored ·{" "}
                            {counted > 0 ? "counted" : "not needed"}
                          </div>
                        </div>
                        <div className="num text-2xl">{formatFP(counted)}</div>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}

            {row.team.isUser && (
              <Button asChild variant="hero" size="lg" className="mt-4 w-full">
                <Link to="/" onClick={onClose}>
                  Edit my lineup
                </Link>
              </Button>
            )}
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
