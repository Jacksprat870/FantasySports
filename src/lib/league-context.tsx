import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
} from "react";

import { EMPTY_SNAPSHOT, getDataSource } from "@/lib/data-source";
import {
  createInitialState,
  leagueReducer,
  type LeagueAction,
  type LeagueState,
  type SavedLeague,
} from "@/lib/league-state";
import type { LeagueSnapshot, Player, RecTeam } from "@/lib/league-types";

const STORAGE_KEY = "qsl-fantasy-v1";

interface LeagueContextValue {
  state: LeagueState;
  dispatch: Dispatch<LeagueAction>;
  snapshot: LeagueSnapshot;
  ready: boolean;
  playerById: Map<string, Player>;
  teamById: Map<string, RecTeam>;
}

const LeagueContext = createContext<LeagueContextValue | null>(null);

export function LeagueProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(leagueReducer, undefined, createInitialState);
  const hydrated = useRef(false);

  // Restore saved choices after mount so server and first client render match.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) dispatch({ type: "hydrate", saved: JSON.parse(raw) as SavedLeague });
    } catch {
      /* ignore corrupt storage */
    }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    const saved: SavedLeague = {
      mode: state.mode,
      period: state.period,
      userLineup: state.userLineup,
      mockStats: state.snapshots.mock?.stats,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }, [state.mode, state.period, state.userLineup, state.snapshots.mock]);

  // Load a data source the first time its mode is used.
  useEffect(() => {
    if (state.snapshots[state.mode] || state.status[state.mode] === "loading") return;
    const mode = state.mode;
    let cancelled = false;
    dispatch({ type: "loadStart", mode });
    getDataSource(mode)
      .load()
      .then((r) => {
        if (!cancelled) dispatch({ type: "loaded", mode, snapshot: r.snapshot, status: r.status });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.mode]);

  const snapshot = state.snapshots[state.mode] ?? EMPTY_SNAPSHOT;
  const value = useMemo<LeagueContextValue>(
    () => ({
      state,
      dispatch,
      snapshot,
      ready: state.status[state.mode] === "ready",
      playerById: new Map(snapshot.players.map((p) => [p.id, p])),
      teamById: new Map(snapshot.recTeams.map((t) => [t.id, t])),
    }),
    [state, snapshot],
  );

  return <LeagueContext.Provider value={value}>{children}</LeagueContext.Provider>;
}

export function useLeague() {
  const ctx = useContext(LeagueContext);
  if (!ctx) throw new Error("useLeague must be used inside LeagueProvider");
  return ctx;
}
