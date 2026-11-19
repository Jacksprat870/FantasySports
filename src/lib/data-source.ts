import { createMockSnapshot } from "@/data/mock-league";
import type { DataMode, LeagueSnapshot, SourceStatus } from "@/lib/league-types";

export interface LoadResult {
  snapshot: LeagueSnapshot;
  status: Extract<SourceStatus, "ready" | "not-connected">;
}

/** Every screen reads league data through one of these. Swap the live one for a real backend. */
export interface LeagueDataSource {
  mode: DataMode;
  load(): Promise<LoadResult>;
}

export const EMPTY_SNAPSHOT: LeagueSnapshot = {
  leagueName: "Q-Sports League",
  recTeams: [],
  players: [],
  weeks: [],
  stats: {},
  fantasyTeams: [],
};

const mockSource: LeagueDataSource = {
  mode: "mock",
  load: async () => ({ snapshot: createMockSnapshot(), status: "ready" }),
};

// Placeholder until a backend exists: fetch players, weekly stats and fantasy teams here.
const liveSource: LeagueDataSource = {
  mode: "live",
  load: async () => ({ snapshot: EMPTY_SNAPSHOT, status: "not-connected" }),
};

export function getDataSource(mode: DataMode): LeagueDataSource {
  return mode === "mock" ? mockSource : liveSource;
}
