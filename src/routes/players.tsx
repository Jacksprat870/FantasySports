import { createFileRoute } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { LiveEmptyState, PageTitle } from "@/components/league/app-shell";
import { FormulaInline, PlayerAvatar } from "@/components/league/player-bits";
import { PlayerDrawer } from "@/components/league/player-drawer";
import { useLeague } from "@/lib/league-context";
import { periodLabel, statLineFor } from "@/lib/league-state";
import { fantasyPoints, formatFP, formatNum } from "@/lib/scoring";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/players")({
  head: () => ({
    meta: [
      { title: "Player Stats · Q-Sports League Fantasy" },
      {
        name: "description",
        content: "Points, rebounds and assists for every Q-Sports League player, with a fantasy score breakdown.",
      },
      { property: "og:title", content: "Player Stats · Q-Sports League Fantasy" },
      {
        property: "og:description",
        content: "See every rec league player's PTS, REB, AST and how their fantasy points add up.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlayersPage,
});

type SortKey = "fp" | "pts" | "reb" | "ast";
const SORTS: { key: SortKey; label: string }[] = [
  { key: "fp", label: "FPTS" },
  { key: "pts", label: "PTS" },
  { key: "reb", label: "REB" },
  { key: "ast", label: "AST" },
];

function PlayersPage() {
  const { state, snapshot, ready, teamById } = useLeague();
  const [sort, setSort] = useState<SortKey>("fp");
  const [openId, setOpenId] = useState<string | null>(null);
  const period = state.period;

  const rows = useMemo(
    () =>
      snapshot.players
        .map((p) => {
          const line = statLineFor(snapshot, p.id, period);
          return { p, line, fp: fantasyPoints(line) };
        })
        .sort((a, b) => (sort === "fp" ? b.fp - a.fp : b.line[sort] - a.line[sort])),
    [snapshot, period, sort],
  );

  if (!ready) return <LiveEmptyState />;

  return (
    <div>
      <PageTitle title="Player stats" kicker={periodLabel(period)} />
      <p className="mb-3 text-sm text-muted-foreground">
        Tap a player to see how their score is built, and adjust their stats.
      </p>

      <div className="mb-3 flex items-center gap-1.5">
        <span className="mr-1 text-xs font-semibold text-muted-foreground">Sort</span>
        {SORTS.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setSort(s.key)}
            className={cn(
              "rounded-full px-3 py-1.5 font-display text-sm font-bold transition",
              sort === s.key ? "bg-court text-court-foreground" : "bg-secondary text-secondary-foreground",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-card">
        <div className="grid grid-cols-[1fr_2.25rem_2.25rem_2.25rem_3.5rem_1rem] items-center gap-1 border-b bg-secondary/60 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          <span>Player</span>
          <span className="text-center text-stat-pts">PTS</span>
          <span className="text-center text-stat-reb">REB</span>
          <span className="text-center text-stat-ast">AST</span>
          <span className="text-right">FPTS</span>
          <span />
        </div>
        <ul className="divide-y">
          {rows.map(({ p, line, fp }, i) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setOpenId(p.id)}
                className="grid w-full grid-cols-[1fr_2.25rem_2.25rem_2.25rem_3.5rem_1rem] items-center gap-1 px-3 py-2.5 text-left transition active:bg-secondary"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="w-4 shrink-0 text-center font-display text-xs font-bold text-muted-foreground">
                    {i + 1}
                  </span>
                  <PlayerAvatar player={p} className="size-9 text-sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {teamById.get(p.teamId)?.short} · <FormulaInline line={line} />
                    </span>
                  </span>
                </span>
                <span className={cn("text-center font-display text-base font-bold", sort === "pts" && "text-stat-pts")}>
                  {formatNum(line.pts)}
                </span>
                <span className={cn("text-center font-display text-base font-bold", sort === "reb" && "text-stat-reb")}>
                  {formatNum(line.reb)}
                </span>
                <span className={cn("text-center font-display text-base font-bold", sort === "ast" && "text-stat-ast")}>
                  {formatNum(line.ast)}
                </span>
                <span className="num text-right text-xl">{formatFP(fp)}</span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <PlayerDrawer playerId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
