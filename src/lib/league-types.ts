import type { StatLine } from "@/lib/scoring";

export type Position = "G" | "F" | "C";
export type DataMode = "mock" | "live";
export type SourceStatus = "idle" | "loading" | "ready" | "not-connected";
/** A single week number, or the whole season. */
export type Period = number | "season";

export interface RecTeam {
  id: string;
  name: string;
  short: string;
}

export interface Player {
  id: string;
  name: string;
  teamId: string;
  position: Position;
  number: number;
}

export interface FantasyTeam {
  id: string;
  name: string;
  owner: string;
  lineup: string[];
  isUser?: boolean;
}

/** stats[week][playerId] */
export type WeeklyStats = Record<number, Record<string, StatLine>>;

export interface LeagueSnapshot {
  leagueName: string;
  recTeams: RecTeam[];
  players: Player[];
  weeks: number[];
  stats: WeeklyStats;
  fantasyTeams: FantasyTeam[];
}
