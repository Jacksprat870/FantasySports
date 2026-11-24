import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Dribbble,
  Info,
  LayoutGrid,
  Loader2,
  RefreshCw,
  Sheet,
  TriangleAlert,
  Trophy,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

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
          <RefreshButton />
        </div>
      </div>
      <SourceStatus />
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

function RefreshButton() {
  const { state, refresh } = useLeague();
  const onClick = async () => {
    const result = await refresh();
    if (!result) return;
    if (result.source === "sheet") {
      toast.success("Stats updated", {
        description: `${result.snapshot.players.length} players · ${result.snapshot.weeks.length} week(s) from your Google Sheet`,
      });
    } else {
      toast.error("Couldn't load the Google Sheet", { description: "Showing sample data for now." });
    }
  };
  return (
    <Button
      variant="soft"
      size="sm"
      className="h-9 rounded-full px-3 text-xs font-bold"
      onClick={onClick}
      disabled={state.loading}
    >
      <RefreshCw className={cn("size-3.5", state.loading && "animate-spin")} />
      {state.loading ? "Loading…" : "Refresh Stats"}
    </Button>
  );
}

function SourceStatus() {
  const { state } = useLeague();
  if (state.source === "sample") {
    return (
      <div className="flex items-center gap-1.5 bg-destructive/10 px-4 py-1.5 text-[11px] font-semibold text-destructive">
        <TriangleAlert className="size-3.5 shrink-0" />
        Couldn't load your Google Sheet. Showing sample data.
      </div>
    );
  }
  if (state.source === "sheet" && state.loadedAt) {
    const time = new Date(state.loadedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    return (
      <div className="flex items-center gap-1.5 px-4 pb-0.5 pt-1.5 text-[11px] font-semibold text-muted-foreground">
        <Sheet className="size-3.5 shrink-0" />
        Google Sheet · updated {time}
      </div>
    );
  }
  return null;
}

function PeriodPicker() {
  const { state, dispatch, snapshot, ready } = useLeague();
  if (!ready) {
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" />
        Loading stats from your Google Sheet…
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

export function LoadingState() {
  return (
    <div className="mt-6 rounded-3xl border border-dashed bg-card p-6 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-secondary">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </span>
      <h2 className="mt-4 font-display text-2xl font-extrabold uppercase">Loading stats…</h2>
      <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">
        Pulling players and weekly numbers from your league's Google Sheet.
      </p>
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
