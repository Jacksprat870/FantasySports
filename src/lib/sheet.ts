// Pure helpers that turn the league's published Google Sheet CSV into a LeagueSnapshot.
import { OPPONENT_TEAMS } from "@/data/mock-league";
import type { FantasyTeam, LeagueSnapshot, Player, RecTeam, WeeklyStats } from "@/lib/league-types";
import { fantasyPoints, sumStatLines, ZERO_LINE } from "@/lib/scoring";

export const REQUIRED_COLUMNS = ["player", "team", "week", "pts", "reb", "ast"] as const;
const LINEUP_SIZE = 5;
const SUB_SIZE = 2;

export class SheetFormatError extends Error {}

/** RFC 4180-ish CSV parser: handles quoted fields, escaped quotes and CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const toNumber = (s: string | undefined) => {
  const n = Number.parseFloat((s ?? "").replace(/,/g, "").trim());
  return Number.isFinite(n) ? Math.max(0, n) : 0;
};

export function snapshotFromCsv(text: string): LeagueSnapshot {
  const [header, ...body] = parseCsv(text);
  if (!header) throw new SheetFormatError("The sheet is empty.");
  const cols = header.map((h) => h.trim().toLowerCase());
  const idx = Object.fromEntries(REQUIRED_COLUMNS.map((c) => [c, cols.indexOf(c)])) as Record<
    (typeof REQUIRED_COLUMNS)[number],
    number
  >;
  const missing = REQUIRED_COLUMNS.filter((c) => idx[c] < 0);
  if (missing.length) {
    throw new SheetFormatError(`Missing column(s): ${missing.map((m) => m.toUpperCase()).join(", ")}`);
  }

  const players = new Map<string, Player & { lastWeek: number }>();
  const teams = new Map<string, RecTeam>();
  const stats: WeeklyStats = {};

  for (const r of body) {
    const name = (r[idx.player] ?? "").trim();
    const week = Number.parseInt((r[idx.week] ?? "").replace(/[^0-9]/g, ""), 10);
    if (!name || !Number.isFinite(week) || week <= 0) continue;
    const teamName = (r[idx.team] ?? "").trim() || "Free Agent";
    const teamId = "t-" + (slug(teamName) || "team");
    if (!teams.has(teamId)) {
      teams.set(teamId, {
        id: teamId,
        name: teamName,
        short: teamName.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase() || "TM",
      });
    }
    const id = "p-" + (slug(name) || "player");
    const existing = players.get(id);
    // A player's listed team is the one from their most recent week.
    if (!existing || week >= existing.lastWeek) players.set(id, { id, name, teamId, lastWeek: week });

    const line = { pts: toNumber(r[idx.pts]), reb: toNumber(r[idx.reb]), ast: toNumber(r[idx.ast]) };
    const weekStats = (stats[week] ??= {});
    weekStats[id] = sumStatLines([weekStats[id] ?? ZERO_LINE, line]);
  }

  if (players.size === 0) throw new SheetFormatError("The sheet has no player rows yet.");

  const playerList: Player[] = [...players.values()]
    .map(({ lastWeek: _lw, ...p }) => p)
    .sort((a, b) => a.name.localeCompare(b.name));
  const weeks = Object.keys(stats)
    .map(Number)
    .sort((a, b) => a - b);

  const snapshot: LeagueSnapshot = {
    leagueName: "Q-Sports League",
    recTeams: [...teams.values()],
    players: playerList,
    weeks,
    stats,
    fantasyTeams: [],
  };
  snapshot.fantasyTeams = [
    { id: "you", name: "Your Team", owner: "You", isUser: true, lineup: [] },
    ...draftOpponents(snapshot),
  ];
  return snapshot;
}

/**
 * Snake-drafts sheet players onto the opponent fantasy teams, best season scorers first,
 * 5 starters then 2 subs each. Teams that get nobody are left out.
 */
export function draftOpponents(snap: Pick<LeagueSnapshot, "players" | "weeks" | "stats">): FantasyTeam[] {
  const seasonFP = (id: string) =>
    fantasyPoints(sumStatLines(snap.weeks.map((w) => snap.stats[w]?.[id] ?? ZERO_LINE)));
  const ranked = [...snap.players].sort(
    (a, b) => seasonFP(b.id) - seasonFP(a.id) || a.name.localeCompare(b.name),
  );
  const teams = OPPONENT_TEAMS.map((t) => ({ ...t, lineup: [] as string[], subs: [] as string[] }));
  const n = teams.length;
  ranked.slice(0, n * (LINEUP_SIZE + SUB_SIZE)).forEach((p, pick) => {
    const round = Math.floor(pick / n);
    const slot = round % 2 === 0 ? pick % n : n - 1 - (pick % n);
    const team = teams[slot];
    if (!team) return;
    (round < LINEUP_SIZE ? team.lineup : team.subs).push(p.id);
  });
  return teams.filter((t) => t.lineup.length > 0);
}
