import { createMockSnapshot } from "@/data/mock-league";
import type { DataSourceKind, LeagueSnapshot } from "@/lib/league-types";
import { snapshotFromCsv } from "@/lib/sheet";

/** The league's Google Sheet, published to the web as CSV (columns: Player, Team, Week, PTS, REB, AST). */
export const SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vS3cjG_TQl8WcfyvG2oAtUxdpEQZ63QmutvowcHe3q9hCMzIYATfbQw4K4-cf0TtEX9R3O1WSXPF1sk/pub?gid=0&single=true&output=csv";

export interface LoadResult {
  snapshot: LeagueSnapshot;
  source: DataSourceKind;
  /** Why the sheet could not be used; set only when falling back to sample data. */
  error: string | null;
}

export const EMPTY_SNAPSHOT: LeagueSnapshot = {
  leagueName: "Q-Sports League",
  recTeams: [],
  players: [],
  weeks: [],
  stats: {},
  fantasyTeams: [],
};

/** Every screen's data comes from here: the Google Sheet, or sample data only if the sheet fails. */
export async function loadLeague(fetchImpl: typeof fetch = fetch): Promise<LoadResult> {
  try {
    // Cache-buster so "Refresh Stats" never gets a stale browser copy.
    const res = await fetchImpl(`${SHEET_CSV_URL}&t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`Google Sheets answered ${res.status}`);
    const text = await res.text();
    if (/^\s*</.test(text)) throw new Error("The sheet link didn't return CSV data");
    return { snapshot: snapshotFromCsv(text), source: "sheet", error: null };
  } catch (e) {
    const error = e instanceof Error ? e.message : "Could not reach the Google Sheet";
    console.warn("[league] Google Sheet failed, using sample data:", error);
    return { snapshot: createMockSnapshot(), source: "sample", error };
  }
}
