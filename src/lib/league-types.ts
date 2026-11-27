import type { StatLine } from "@/lib/scoring";

export type Position = "G" | "F" | "C";
/** Where the current numbers came from: the league Google Sheet, or built-in sample data. */
export type DataSourceKind = "sheet" | "sample";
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
  /** Sample data only; the sheet has no position column. */
  position?: Position;
  number?: number;
}

export interface FantasyTeam {
  id: string;
  name: string;
  owner: string;
  lineup: string[];
  /** Alternates, in order. They only score when a starter scores 0 that week. */
  subs?: string[];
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
