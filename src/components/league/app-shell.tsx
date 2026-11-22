import { Link } from "@tanstack/react-router";
import { BookOpen, Dribbble, Info, Plug, Trophy, Users, LayoutGrid } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useLeague } from "@/lib/league-context";
import type { DataMode } from "@/lib/league-types";
import { cn } from "@/lib/utils";
import { ScoringRulesCard } from "./scoring-rules";

// Only <main> scrolls; header and bottom nav are plain flex rows. iOS (esp. in-app
// browsers) misplaces position:fixed bars during scroll, so we avoid fixed positioning.
export function AppShell({ children }: { children: ReactNode }) {

  return (
    <div className="h-app mx-auto flex max-w-md flex-col overflow-hidden bg-background sm:border-x sm:shadow-card">
      <AppHeader />
      <main id="app-scroll" className="scroll-pane flex-1 px-4 pb-6 pt-4">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}

function AppHeader() {
  return (
    <header className="z-30 shrink-0 border-b bg-background">
      <div className="flex items-center justify-between gap-2 px-4 pt-3">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-pop">
            <Dribbble className="size-5" />
          </span>
          <span className="min-w-0 leading-none">
            <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
              Q-Sports League
            </span>
            <span className="block font-display text-xl font-extrabold uppercase tracking-tight">
              Fantasy Hoops
            </span>
          </span>
        </Link>
        <div className="flex items-center gap-1.5">
          <RulesDialogButton />
          <DataModeToggle />
        </div>
      </div>
      <PeriodPicker />
    </header>
  );
}

function RulesDialogButton() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Scoring rules">
          <Info className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-3xl">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-2xl font-extrabold uppercase">
            Scoring rules
          </DialogTitle>
          <DialogDescription>Every stat a starter records turns into fantasy points.</DialogDescription>
        </DialogHeader>
        <ScoringRulesCard />
      </DialogContent>
    </Dialog>
  );
}

function DataModeToggle() {
  const { state, dispatch } = useLeague();
  const modes: { mode: DataMode; label: string }[] = [
    { mode: "mock", label: "Sample" },
    { mode: "live", label: "Live" },
  ];
  return (
    <div
      role="radiogroup"
      aria-label="Data source"
      className="flex rounded-full bg-secondary p-0.5 text-xs font-bold"
    >
      {modes.map(({ mode, label }) => {
        const active = state.mode === mode;
        return (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => dispatch({ type: "setMode", mode })}
            className={cn(
              "flex items-center gap-1 rounded-full px-2.5 py-1.5 transition",
              active ? "bg-card text-foreground shadow-card" : "text-muted-foreground",
            )}
          >
            {mode === "live" && (
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  active ? "bg-destructive" : "bg-muted-foreground/50",
                )}
              />
            )}
            {label}
          </button>
        );
      })}
    </div>
  );
}

function PeriodPicker() {
  const { state, dispatch, snapshot, ready } = useLeague();
  if (!ready) {
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-muted-foreground">
        <Plug className="size-3.5" />
        Live mode · no league backend connected
      </div>
    );
  }
  const options = [...snapshot.weeks.map((w) => ({ value: w as number | "season", label: `Wk ${w}` })), { value: "season" as const, label: "Season" }];
  return (
    <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 py-2.5">
      {options.map((o) => {
        const active = state.period === o.value;
        return (
          <button
            key={o.label}
            type="button"
            onClick={() => dispatch({ type: "setPeriod", period: o.value })}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 font-display text-sm font-bold uppercase tracking-wide transition",
              active
                ? "bg-court text-court-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-secondary/70",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

const NAV = [
  { to: "/", label: "Lineup", icon: LayoutGrid },
  { to: "/players", label: "Players", icon: Users },
  { to: "/standings", label: "Standings", icon: Trophy },
  { to: "/rules", label: "Rules", icon: BookOpen },
] as const;

function BottomNav() {
  return (
    <nav className="z-40 shrink-0">
      <div className="grid grid-cols-4 border-t bg-card px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-1.5">
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: true }}
            className="group flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold text-muted-foreground transition data-[status=active]:text-primary"
          >
            <span className="grid h-7 w-12 place-items-center rounded-full transition group-data-[status=active]:bg-accent">
              <Icon className="size-5" />
            </span>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function LiveEmptyState() {
  const { state, dispatch } = useLeague();
  const loading = state.status.live === "loading";
  return (
    <div className="mt-6 rounded-3xl border border-dashed bg-card p-6 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-secondary">
        <Plug className="size-6 text-muted-foreground" />
      </span>
      <h2 className="mt-4 font-display text-2xl font-extrabold uppercase">
        {loading ? "Connecting…" : "No backend connected"}
      </h2>
      <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">
        Live mode will pull real players, weekly box scores and fantasy teams from your league's
        database. Until it's wired up, this screen stays empty.
      </p>
      <Button variant="hero" className="mt-5" onClick={() => dispatch({ type: "setMode", mode: "mock" })}>
        Use sample data
      </Button>
    </div>
  );
}

export function PageTitle({ title, kicker, right }: { title: string; kicker?: string; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        {kicker && (
          <div className="text-xs font-bold uppercase tracking-widest text-primary">{kicker}</div>
        )}
        <h1 className="font-display text-3xl font-extrabold uppercase leading-none">{title}</h1>
      </div>
      {right}
    </div>
  );
}

export function SectionTitle({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{title}</h2>
      {right}
    </div>
  );
}
