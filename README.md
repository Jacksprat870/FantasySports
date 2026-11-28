# Court Captain Fantasy Hoops

Build a mobile-first web prototype for a Fantasy Basketball app for a rec basketball league (Q-Sports League). Keep the design clean, modern, and easy to use on a phone screen.

Only track three stat categories:

- Points (PTS) = 1 point each

- Rebounds (REB) = 1.5 points each

- Assists (AST) = 2 points each

Create realistic sample rec league players (with name, team, and position) and sample weekly game stats so I can test the app right away without needing a live database yet. Also include a simple toggle or mode switch so I can see how it looks with sample/mock data versus being wired up to a real backend later.

Include these core screens/views:

1. Lineup / Roster Builder: Let a user pick a starting lineup of players (e.g., 5 starters) and see their projected or calculated fantasy points based on PTS * 1 + REB * 1.5 + AST * 2.

2. Player Stats & Scoring Breakdown: Show each player's PTS, REB, and AST alongside their total fantasy points and a clear breakdown of how the score was calculated.

3. League Standings: A simple leaderboard showing fantasy teams ranked by total fantasy points, with a way to tap a team to inspect its lineup.

4. Scoring Rules Reference: A clear card or modal showing the exact scoring rules (Point = 1, Rebound = 1.5, Assist = 2).

Keep the UI responsive for mobile browsers, use bold numbers for fantasy totals, and make sure all math updates dynamically when a lineup changes or sample stats are adjusted.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://court-captain-fantasy-hoops.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d90966c6-be1d-45b1-9700-c7213ff9bd60).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
