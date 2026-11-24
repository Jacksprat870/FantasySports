import type { FantasyTeam, LeagueSnapshot, Player, Position, RecTeam, WeeklyStats } from "@/lib/league-types";

const REC_TEAMS: RecTeam[] = [
  { id: "ssb", name: "Southside Ballers", short: "SSB" },
  { id: "rim", name: "Rim Wreckers", short: "RIM" },
  { id: "mnh", name: "Monday Night Hoops", short: "MNH" },
  { id: "brk", name: "The Bricklayers", short: "BRK" },
  { id: "dbd", name: "Dad Bod Dynasty", short: "DBD" },
  { id: "net", name: "Net Gains", short: "NET" },
];

// [name, team, position, jersey, avg PTS, avg REB, avg AST]
type Row = [string, string, Position, number, number, number, number];
const ROSTER: Row[] = [
  ["Marcus Reed", "ssb", "G", 3, 19, 4, 5],
  ["Tyrese Coleman", "ssb", "G", 11, 12, 3, 7],
  ["Jordan Pike", "ssb", "F", 23, 11, 7, 2],
  ["Andre Wallace", "ssb", "F", 8, 9, 6, 2],
  ["Devon Okafor", "ssb", "C", 34, 10, 11, 1],
  ["Chris Delgado", "rim", "G", 1, 14, 3, 6],
  ["Kenny Tran", "rim", "G", 5, 16, 2, 3],
  ["Malik Johnson", "rim", "F", 21, 17, 8, 3],
  ["Sam Whitfield", "rim", "F", 14, 7, 5, 3],
  ["Lou Harmon", "rim", "C", 50, 8, 13, 2],
  ["Derek Shaw", "mnh", "G", 10, 13, 4, 8],
  ["Isaiah Brooks", "mnh", "G", 2, 15, 3, 4],
  ["Ryan Kowalski", "mnh", "F", 33, 10, 6, 2],
  ["Terrence Vaughn", "mnh", "F", 4, 14, 9, 2],
  ["Nate Oduya", "mnh", "C", 44, 12, 10, 2],
  ["Mike Sullivan", "brk", "G", 12, 9, 2, 4],
  ["Javier Ruiz", "brk", "G", 7, 18, 3, 4],
  ["Darnell Price", "brk", "F", 24, 15, 7, 3],
  ["Corey Fitzgerald", "brk", "F", 31, 6, 5, 2],
  ["Paul Anders", "brk", "C", 55, 9, 9, 1],
  ["Steve Morrison", "dbd", "G", 40, 8, 3, 6],
  ["Greg Patel", "dbd", "G", 9, 11, 2, 5],
  ["Tony Russo", "dbd", "F", 15, 13, 6, 2],
  ["Brian McKay", "dbd", "F", 42, 7, 8, 2],
  ["Hank Dubois", "dbd", "C", 0, 10, 12, 3],
  ["Eli Washington", "net", "G", 6, 20, 5, 6],
  ["Omar Haddad", "net", "G", 13, 10, 3, 9],
  ["Luke Brennan", "net", "F", 20, 12, 6, 3],
  ["Xavier Grant", "net", "F", 32, 16, 7, 3],
  ["Quentin Moss", "net", "C", 45, 11, 12, 2],
];

const WEEKS = [1, 2, 3, 4];

const pid = (name: string) => "p-" + name.toLowerCase().replace(/[^a-z]+/g, "-");

// Deterministic PRNG so sample stats are identical on server and client.
function seeded(seed: number) {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

const vary = (avg: number, seed: number) =>
  Math.max(0, Math.round(avg * (0.55 + seeded(seed) * 0.9)));

const FANTASY_TEAMS: FantasyTeam[] = [
  {
    id: "you",
    name: "Your Team",
    owner: "You",
    isUser: true,
    lineup: [pid("Marcus Reed"), pid("Lou Harmon"), pid("Derek Shaw")],
  },
  {
    id: "glass",
    name: "Glass Cleaners",
    owner: "Dana K.",
    lineup: ["Devon Okafor", "Lou Harmon", "Quentin Moss", "Hank Dubois", "Terrence Vaughn"].map(pid),
  },
  {
    id: "pnr",
    name: "Pick & Roll Club",
    owner: "Rashad M.",
    lineup: ["Derek Shaw", "Omar Haddad", "Tyrese Coleman", "Chris Delgado", "Nate Oduya"].map(pid),
  },
  {
    id: "ftf",
    name: "Free Throw Frenzy",
    owner: "Leah S.",
    lineup: ["Javier Ruiz", "Kenny Tran", "Isaiah Brooks", "Malik Johnson", "Paul Anders"].map(pid),
  },
  {
    id: "fbfc",
    name: "Fast Break FC",
    owner: "Victor L.",
    lineup: ["Eli Washington", "Marcus Reed", "Xavier Grant", "Darnell Price", "Devon Okafor"].map(
      pid,
    ),
  },
  {
    id: "bench",
    name: "Bench Mob",
    owner: "Jamal T.",
    lineup: ["Mike Sullivan", "Steve Morrison", "Corey Fitzgerald", "Brian McKay", "Ryan Kowalski"].map(
      pid,
    ),
  },
];

/** Opponent fantasy teams; the sheet loader reuses their names. */
export const OPPONENT_TEAMS = FANTASY_TEAMS.filter((t) => !t.isUser).map(({ id, name, owner }) => ({
  id,
  name,
  owner,
}));

export function createMockSnapshot(): LeagueSnapshot {
  const players: Player[] = ROSTER.map(([name, teamId, position, number]) => ({
    id: pid(name),
    name,
    teamId,
    position,
    number,
  }));

  const stats: WeeklyStats = {};
  for (const week of WEEKS) {
    stats[week] = {};
    for (const [name, , , , pts, reb, ast] of ROSTER) {
      const base = hash(`${name}-${week}`);
      stats[week][pid(name)] = {
        pts: vary(pts, base),
        reb: vary(reb, base + 1),
        ast: vary(ast, base + 2),
      };
    }
  }

  return {
    leagueName: "Q-Sports League",
    recTeams: REC_TEAMS.map((t) => ({ ...t })),
    players,
    weeks: [...WEEKS],
    stats,
    fantasyTeams: FANTASY_TEAMS.map((t) => ({ ...t, lineup: [...t.lineup] })),
  };
}
