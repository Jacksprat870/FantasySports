import { createFileRoute } from "@tanstack/react-router";
import { Check, GripVertical, Plus, Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { LoadingState, SectionTitle } from "@/components/league/app-shell";
import { PlayerAvatar, StatInline } from "@/components/league/player-bits";
import { PlayerDrawer } from "@/components/league/player-drawer";
import { STAT_BG, STAT_TEXT } from "@/components/league/scoring-rules";
import { Input } from "@/components/ui/input";
import { useLineupDrag } from "@/hooks/use-lineup-drag";
import { useLeague } from "@/lib/league-context";
import {
  LINEUP_SIZE,
  SUB_SIZE,
  subPointsFor,
  teamFP,
  lineupStatLine,
  periodLabel,
  playerFP,
  projectedFP,
  statLineFor,
} from "@/lib/league-state";
import type { Position } from "@/lib/league-types";
import { formatFP, formatNum, scoreBreakdown } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import leagueLogo from "@/assets/q-sports-logo.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "My Lineup · Q-Sports League Fantasy" },
      {
        name: "description",
        content: "Build your starting five for Q-Sports League fantasy basketball and watch your points add up.",
      },
      { property: "og:title", content: "My Lineup · Q-Sports League Fantasy" },
      {
        property: "og:description",
        content: "Pick five rec league starters and track fantasy points from PTS, REB and AST.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LineupPage,
});

const POSITIONS: ("All" | Position)[] = ["All", "G", "F", "C"];

function LineupPage() {
  const { state, dispatch, snapshot, ready, lineup, subs, teamById } = useLeague();
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [pos, setPos] = useState<"All" | Position>("All");
  const { draggingId, overId, offsetY, dragHandleProps } = useLineupDrag((sourceId, targetId) =>
    dispatch({ type: "swapPlayers", sourceId, targetId }),
  );
  const period = state.period;

  const pool = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snapshot.players
      .filter((p) => pos === "All" || p.position === pos)
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          teamById.get(p.teamId)?.name.toLowerCase().includes(q),
      )
      .map((p) => ({ player: p, fp: playerFP(snapshot, p.id, period) }))
      .sort((a, b) => b.fp - a.fp);
  }, [snapshot, period, query, pos, teamById]);

  if (!ready) return <LoadingState />;
  const hasPositions = snapshot.players.some((p) => p.position);

  const total = teamFP(snapshot, lineup, subs, period);
  const subPts = subPointsFor(snapshot, lineup, subs, period);
  const projected = lineup.reduce((s, id) => s + projectedFP(snapshot, id), 0);
  const { parts } = scoreBreakdown(lineupStatLine(snapshot, lineup, period));
  const full = lineup.length >= LINEUP_SIZE && subs.length >= SUB_SIZE;
  const slots = Array.from({ length: LINEUP_SIZE }, (_, i) => lineup[i] ?? null);
  const subSlots = Array.from({ length: SUB_SIZE }, (_, i) => subs[i] ?? null);
  const openSpots = LINEUP_SIZE - lineup.length + SUB_SIZE - subs.length;

  return (
    <div>
      {/* Score card */}
      <section className="court-surface team-watermark-surface overflow-hidden rounded-3xl p-5 shadow-card">
        <img src={leagueLogo.url} alt="" aria-hidden="true" className="team-watermark" />
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-court-foreground/70">
          <span>Your Team</span>
          <span>{periodLabel(period)}</span>
        </div>
        <div className="mt-2 flex items-end gap-2">
          <span key={total} className="num animate-pop text-7xl leading-[0.85]">
            {formatFP(total)}
          </span>
          <span className="pb-1 font-display text-lg font-bold text-court-foreground/70">FPTS</span>
        </div>
        <div className="mt-2 text-sm text-court-foreground/70">
          Projected <b className="num text-base text-court-foreground">{formatFP(projected)}</b> /wk
          · {lineup.length}/{LINEUP_SIZE} starters · {subs.length}/{SUB_SIZE} subs
        </div>

        <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-court-foreground/10">
          {total > 0 &&
            parts.map((p) => (
              <div
                key={p.key}
                className={cn("h-full transition-all duration-500", STAT_BG[p.key])}
                style={{ width: `${(p.points / total) * 100}%` }}
              />
            ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
          {parts.map((p) => (
            <div key={p.key}>
              <span className={cn("font-bold", STAT_TEXT[p.key])}>{p.abbr}</span>{" "}
              <span className="text-court-foreground/60">
                {formatNum(p.count)} × {p.multiplier}
              </span>
              <div className="num text-lg text-court-foreground">{formatNum(p.points)}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Starters */}
      <section className="mt-6">
        <SectionTitle
          title="Starting five"
          right={
            lineup.length + subs.length > 0 && (
              <button
                type="button"
                onClick={() => dispatch({ type: "clearLineup" })}
                className="text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                Clear
              </button>
            )
          }
        />
        <ol className="space-y-2">
          {slots.map((id, i) => {
            const p = id ? snapshot.players.find((x) => x.id === id) : undefined;
            if (!p)
              return (
                <li
                  key={`empty-${i}`}
                  className="flex h-[68px] items-center gap-3 rounded-2xl border-2 border-dashed px-3 text-sm text-muted-foreground"
                >
                  <span className="grid size-11 place-items-center rounded-full bg-secondary font-display text-lg font-bold">
                    {i + 1}
                  </span>
                  Empty slot · add a player below
                </li>
              );
            return (
              <li
                key={p.id}
                data-lineup-player={p.id}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border bg-card p-3 shadow-card",
                  draggingId === p.id ? "relative z-50 shadow-pop" : "animate-pop",
                  overId === p.id && "border-primary ring-2 ring-primary/20",
                )}
                style={
                  draggingId === p.id
                    ? { transform: `translateY(${offsetY}px) scale(1.02)`, transition: "none" }
                    : undefined
                }
              >
                <button
                  type="button"
                  {...dragHandleProps(p.id)}
                  onClick={() => setOpenId(p.id)}
                  className={cn(
                    "flex min-w-0 flex-1 items-center gap-3 text-left",
                    draggingId === p.id ? "cursor-grabbing" : "cursor-grab",
                  )}
                >
                  <PlayerAvatar player={p} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{p.name}</div>
                    <StatInline line={statLineFor(snapshot, p.id, period)} />
                  </div>
                  <span className="num text-2xl">{formatFP(playerFP(snapshot, p.id, period))}</span>
                  <GripVertical aria-hidden="true" className="size-4 shrink-0 text-muted-foreground/50" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${p.name}`}
                  onClick={() => dispatch({ type: "removeFromLineup", playerId: p.id })}
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground transition hover:text-destructive active:scale-90"
                >
                  <X className="size-4" />
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <GripVertical className="size-3.5" /> Drag a name onto another player to swap spots.
        </p>
      </section>

      {/* Subs */}
      <section className="mt-6">
        <SectionTitle title="Subs" />
        <p className="-mt-1 mb-2 text-xs text-muted-foreground">
          A sub only scores if one of your starters gets 0 that week. Sub 1 covers first.
        </p>
        <ol className="space-y-2">
          {subSlots.map((id, i) => {
            const p = id ? snapshot.players.find((x) => x.id === id) : undefined;
            if (!p)
              return (
                <li
                  key={`empty-sub-${i}`}
                  className="flex h-[68px] items-center gap-3 rounded-2xl border-2 border-dashed px-3 text-sm text-muted-foreground"
                >
                  <span className="grid size-11 place-items-center rounded-full bg-secondary font-display text-sm font-bold">
                    S{i + 1}
                  </span>
                  Empty sub spot
                </li>
              );
            const counted = subPts.get(p.id) ?? 0;
            return (
              <li
                key={p.id}
                data-lineup-player={p.id}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border bg-card/70 p-3",
                  draggingId === p.id ? "relative z-50 bg-card shadow-pop" : "animate-pop",
                  overId === p.id && "border-primary ring-2 ring-primary/20",
                )}
                style={
                  draggingId === p.id
                    ? { transform: `translateY(${offsetY}px) scale(1.02)`, transition: "none" }
                    : undefined
                }
              >
                <button
                  type="button"
                  {...dragHandleProps(p.id)}
                  onClick={() => setOpenId(p.id)}
                  className={cn(
                    "flex min-w-0 flex-1 items-center gap-3 text-left",
                    draggingId === p.id ? "cursor-grabbing" : "cursor-grab",
                  )}
                >
                  <PlayerAvatar player={p} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">
                      <span className="mr-1 text-xs font-bold text-primary">S{i + 1}</span>
                      {p.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatFP(playerFP(snapshot, p.id, period))} scored ·{" "}
                      {counted > 0 ? (
                        <b className="text-foreground">counted</b>
                      ) : (
                        "not needed"
                      )}
                    </div>
                  </div>
                  <span className={cn("num text-2xl", counted === 0 && "text-muted-foreground/50")}>
                    {formatFP(counted)}
                  </span>
                  <GripVertical aria-hidden="true" className="size-4 shrink-0 text-muted-foreground/50" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${p.name}`}
                  onClick={() => dispatch({ type: "removeFromLineup", playerId: p.id })}
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground transition hover:text-destructive active:scale-90"
                >
                  <X className="size-4" />
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Player pool */}
      <section className="mt-7">
        <SectionTitle
          title="Player pool"
          right={
            <span className="text-xs text-muted-foreground">
              {full
                ? "Lineup full, remove someone to swap"
                : lineup.length < LINEUP_SIZE
                  ? `${openSpots} spots open`
                  : `Starters set · ${SUB_SIZE - subs.length} sub spots open`}
            </span>
          }
        />
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search players or teams"
            className="h-11 rounded-full bg-card pl-9"
          />
        </div>
        {hasPositions && (
        <div className="mt-2 flex gap-1.5">
          {POSITIONS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPos(p)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-bold transition",
                pos === p ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground",
              )}
            >
              {p === "All" ? "All" : p === "G" ? "Guards" : p === "F" ? "Forwards" : "Centers"}
            </button>
          ))}
        </div>
        )}

        <ul className="mt-3 divide-y overflow-hidden rounded-2xl border bg-card">
          {pool.map(({ player: p, fp }) => {
            const picked = lineup.includes(p.id) || subs.includes(p.id);
            return (
              <li key={p.id} className={cn("flex items-center gap-3 px-3 py-2.5", picked && "bg-accent/50")}>
                <button
                  type="button"
                  onClick={() => setOpenId(p.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <PlayerAvatar player={p} className="size-10 text-sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">
                      {p.name}{" "}
                      <span className="font-normal text-muted-foreground">
                        · {teamById.get(p.teamId)?.short}
                      </span>
                    </div>
                    <StatInline line={statLineFor(snapshot, p.id, period)} />
                  </div>
                  <span className="num text-xl">{formatFP(fp)}</span>
                </button>
                <button
                  type="button"
                  aria-label={picked ? `Remove ${p.name}` : `Add ${p.name}`}
                  disabled={!picked && full}
                  onClick={() =>
                    dispatch({ type: picked ? "removeFromLineup" : "addPlayer", playerId: p.id })
                  }
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full transition active:scale-90 disabled:opacity-30",
                    picked ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground",
                  )}
                >
                  {picked ? <Check className="size-4" /> : <Plus className="size-4" />}
                </button>
              </li>
            );
          })}
          {pool.length === 0 && (
            <li className="p-6 text-center text-sm text-muted-foreground">No players match.</li>
          )}
        </ul>
      </section>

      <PlayerDrawer playerId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
