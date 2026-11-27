import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { useState } from "react";

import { PageTitle, SectionTitle } from "@/components/league/app-shell";
import { ScoreBreakdown } from "@/components/league/score-breakdown";
import { ScoringRulesCard } from "@/components/league/scoring-rules";
import { Button } from "@/components/ui/button";
import { useLeague } from "@/lib/league-context";
import { LINEUP_SIZE } from "@/lib/league-state";
import type { StatLine } from "@/lib/scoring";

export const Route = createFileRoute("/rules")({
  head: () => ({
    meta: [
      { title: "Scoring Rules · Q-Sports League Fantasy" },
      {
        name: "description",
        content: "How Q-Sports League fantasy points work: Point = 1, Rebound = 1.5, Assist = 2.",
      },
      { property: "og:title", content: "Scoring Rules · Q-Sports League Fantasy" },
      {
        property: "og:description",
        content: "Point = 1, Rebound = 1.5, Assist = 2. Try the calculator.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RulesPage,
});

function RulesPage() {
  const { state, dispatch } = useLeague();
  const [example, setExample] = useState<StatLine>({ pts: 20, reb: 8, ast: 5 });

  return (
    <div className="space-y-7">
      <div>
        <PageTitle title="Scoring rules" kicker="How points work" />
        <ScoringRulesCard className="mt-4" />
      </div>

      <section>
        <SectionTitle title="Try it" />
        <p className="mb-2 text-sm text-muted-foreground">
          Tap − / + to build a stat line and watch the score update.
        </p>
        <ScoreBreakdown
          line={example}
          onAdjust={(key, delta) =>
            setExample((e) => ({ ...e, [key]: Math.max(0, e[key] + delta) }))
          }
        />
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <SectionTitle title="Lineups" />
        <ul className="space-y-1.5 text-sm">
          <li>• Start any {LINEUP_SIZE} players, no position limits.</li>
          <li>• Pick 2 subs too. A sub only scores when one of your starters gets 0 fantasy points that week.</li>
          <li>• Sub 1 covers the first starter with 0, Sub 2 the next. If every starter scores, subs don't count.</li>
          <li>• Standings rank teams by total fantasy points for the selected week or season.</li>
        </ul>
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <SectionTitle title="Data source" />
        <p className="text-sm text-muted-foreground">
          {state.source === "sample" ? (
            <>
              Your Google Sheet couldn't be loaded, so you're seeing{" "}
              <b className="text-foreground">sample data</b>. Tap Refresh Stats at the top to try
              again.
            </>
          ) : (
            <>
              Players and weekly stats come from the league's{" "}
              <b className="text-foreground">Google Sheet</b> (Player, Team, Week, PTS, REB, AST).
              After you update the sheet, tap Refresh Stats at the top. Google can take a few
              minutes to publish sheet changes.
            </>
          )}
        </p>
        {state.source === "sample" && (
          <Button
            variant="soft"
            className="mt-3"
            onClick={() => dispatch({ type: "resetSampleStats" })}
          >
            <RotateCcw />
            Reset sample stats
          </Button>
        )}
      </section>
    </div>
  );
}
