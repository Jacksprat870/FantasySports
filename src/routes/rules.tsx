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
          <li>• Only your starters' stats count toward your team total.</li>
          <li>• Standings rank teams by total fantasy points for the selected week or season.</li>
        </ul>
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <SectionTitle title="Data source" />
        <p className="text-sm text-muted-foreground">
          You're viewing{" "}
          <b className="text-foreground">{state.mode === "mock" ? "sample data" : "live mode"}</b>.
          Switch with Sample / Live at the top. Live mode stays empty until a league backend is
          connected.
        </p>
        {state.mode === "mock" && (
          <Button
            variant="soft"
            className="mt-3"
            onClick={() => dispatch({ type: "resetMockStats" })}
          >
            <RotateCcw />
            Reset sample stats
          </Button>
        )}
      </section>
    </div>
  );
}
