<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All league data loads through `loadLeague()` in `src/lib/data-source.ts` (published Google Sheet CSV, fetched in the browser; sample data only on failure); CSV parsing lives in pure `src/lib/sheet.ts`. Why: one entry point for every screen, and the parser stays unit-tested.
- Scoring math lives only in `src/lib/scoring.ts` and derived league math in `src/lib/league-state.ts` (pure, unit-tested). Why: every screen must show identical numbers.
- App state (loaded snapshot, period, lineup) lives in `LeagueProvider` mounted in `__root.tsx`, saved to localStorage after mount. Why: edits update all screens instantly and SSR output stays deterministic.
- Save starter/sub selections by period in the league reducer, migrate the legacy shared roster into each week, and keep Season's own roster and scoring unchanged. Why: weekly edits cannot overwrite another week's or Season's selections.
- Pages scroll inside `#app-scroll` in `AppShell`; header and bottom nav are non-fixed flex rows and the router resets `#app-scroll` via `scrollToTopSelectors`. Why: iOS in-app browsers misplace `position: fixed` bars while scrolling.
