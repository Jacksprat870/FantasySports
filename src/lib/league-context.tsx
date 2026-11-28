import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
} from "react";

import { EMPTY_SNAPSHOT, loadLeague, type LoadResult } from "@/lib/data-source";
import {
  activeLineup,
  activeSubs,
  createInitialState,
  leagueReducer,
  type LeagueAction,
  type LeagueState,
  type SavedLeague,
} from "@/lib/league-state";
import type { LeagueSnapshot, Player, RecTeam } from "@/lib/league-types";

// v2: saved data from the old Sample/Live version is ignored.
const STORAGE_KEY = "qsl-fantasy-v2";

interface LeagueContextValue {
  state: LeagueState;
  dispatch: Dispatch<LeagueAction>;
  snapshot: LeagueSnapshot;
  /** True once the first load (sheet or backup sample data) has finished. */
  ready: boolean;
  /** The user's starters that exist in the current data. */
  lineup: string[];
  /** The user's subs (alternates) that exist in the current data. */
  subs: string[];
  /** Pull fresh numbers from the Google Sheet. Resolves with the result. */
  refresh: () => Promise<LoadResult | null>;
  playerById: Map<string, Player>;
  teamById: Map<string, RecTeam>;
}

const LeagueContext = createContext<LeagueContextValue | null>(null);

export function LeagueProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(leagueReducer, undefined, createInitialState);
  const hydrated = useRef(false);
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++requestId.current;
    dispatch({ type: "loadStart" });
    const result = await loadLeague();
    if (id !== requestId.current) return null; // a newer refresh took over
    dispatch({ type: "loaded", result, at: Date.now() });
    return result;
  }, []);

  // Restore saved choices after mount so server and first client render match, then load the sheet.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) dispatch({ type: "hydrate", saved: JSON.parse(raw) as SavedLeague });
    } catch {
      /* ignore corrupt storage */
    }
    hydrated.current = true;
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!hydrated.current) return;
    const saved: SavedLeague = {
      period: state.period,
      userLineup: state.userLineup,
      userSubs: state.userSubs,
      periodLineups: state.periodLineups,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }, [state.period, state.userLineup, state.userSubs, state.periodLineups]);

  const snapshot = state.snapshot ?? EMPTY_SNAPSHOT;
  const value = useMemo<LeagueContextValue>(
    () => ({
      state,
      dispatch,
      snapshot,
      ready: state.snapshot !== null,
      lineup: activeLineup(state.snapshot, state.userLineup),
      subs: activeSubs(state.snapshot, state.userLineup, state.userSubs),
      refresh,
      playerById: new Map(snapshot.players.map((p) => [p.id, p])),
      teamById: new Map(snapshot.recTeams.map((t) => [t.id, t])),
    }),
    [state, snapshot, refresh],
  );

  return <LeagueContext.Provider value={value}>{children}</LeagueContext.Provider>;
}

export function useLeague() {
  const ctx = useContext(LeagueContext);
  if (!ctx) throw new Error("useLeague must be used inside LeagueProvider");
  return ctx;
}
