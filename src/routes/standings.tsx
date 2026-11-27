import { createFileRoute } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { LoadingState, PageTitle } from "@/components/league/app-shell";
import { PlayerAvatar } from "@/components/league/player-bits";
import { TeamDrawer } from "@/components/league/team-drawer";
import { useLeague } from "@/lib/league-context";
import { computeStandings, periodLabel } from "@/lib/league-state";
import { formatFP } from "@/lib/scoring";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/standings")({
  head: () => ({
    meta: [
      { title: "Standings · Q-Sports League Fantasy" },
      {
        name: "description",
        content: "Q-Sports League fantasy basketball leaderboard, ranked by total fantasy points.",
      },
      { property: "og:title", content: "Standings · Q-Sports League Fantasy" },
      {
        property: "og:description",
        content: "See which fantasy team leads the Q-Sports League and inspect every lineup.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StandingsPage,
});

const RANK_STYLE: Record<number, string> = {
  1: "bg-gold text-court",
  2: "bg-silver text-court",
  3: "bg-bronze text-court-foreground",
};

function StandingsPage() {
  const { state, snapshot, ready, playerById } = useLeague();
  const [openTeamId, setOpenTeamId] = useState<string | null>(null);
  const period = state.period;
  const rows = useMemo(
    () => computeStandings(snapshot, state.userLineup, period, state.userSubs),
    [snapshot, state.userLineup, state.userSubs, period],
  );

  if (!ready) return <LoadingState />;
  const openRow = rows.find((r) => r.team.id === openTeamId) ?? null;

  return (
    <div>
      <PageTitle title="Standings" kicker={periodLabel(period)} />
      <p className="mb-4 text-sm text-muted-foreground">
        Ranked by total fantasy points. Tap a team to see its lineup.
      </p>

      <ol className="space-y-2">
        {rows.map((r) => (
          <li key={r.team.id}>
            <button
              type="button"
              onClick={() => setOpenTeamId(r.team.id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl border bg-card p-3 text-left shadow-card transition active:scale-[0.99]",
                r.team.isUser && "border-primary ring-2 ring-primary/25",
              )}
            >
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold",
                  RANK_STYLE[r.rank] ?? "bg-secondary text-secondary-foreground",
                )}
              >
                {r.rank}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate font-display text-lg font-bold uppercase leading-tight">
                    {r.team.name}
                  </span>
                  {r.team.isUser && (
                    <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
                      You
                    </span>
                  )}
                </span>
                <span className="block text-xs text-muted-foreground">{r.team.owner}</span>
                <span className="mt-1.5 flex -space-x-2">
                  {r.team.lineup.map((id) => {
                    const p = playerById.get(id);
                    return p ? (
                      <PlayerAvatar
                        key={id}
                        player={p}
                        className="size-7 border-2 border-card text-[10px] [&>span]:hidden"
                      />
                    ) : null;
                  })}
                </span>
              </span>
              <span className="text-right">
                <span key={r.total} className="num block animate-pop text-3xl leading-none">
                  {formatFP(r.total)}
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  {r.rank === 1 ? "Leader" : `−${formatFP(r.behind)}`}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </button>
          </li>
        ))}
      </ol>

      <TeamDrawer row={openRow} onClose={() => setOpenTeamId(null)} />
    </div>
  );
}
