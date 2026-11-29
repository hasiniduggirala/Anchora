import { AlertTriangle, Lightbulb, ShieldCheck, TrendingUp } from "lucide-react";
import type { RiskAssessment } from "@/lib/risk-engine";
import { display, NOT_AVAILABLE, type Reported } from "@/lib/webhook-mapping";
import { cn } from "@/lib/utils";

type Insight = { title: string; detail: string };

const RECOMMENDATION_TONE: Record<string, string> = {
  Pursue: "text-signal",
  "Pursue with conditions": "text-primary",
  Renegotiate: "text-brass",
  Pass: "text-destructive",
};

export function AnalystBrief({
  risk,
  analysis,
  scenarioLabel,
  reported,
}: {
  risk: RiskAssessment;
  analysis: Record<string, any>;
  scenarioLabel: string;
  reported?: Reported | null;
}) {
  const groups: { key: string; title: string; icon: typeof ShieldCheck; items: Insight[] }[] = [
    { key: "strengths", title: "Strengths", icon: ShieldCheck, items: analysis.strengths ?? [] },
    { key: "weaknesses", title: "Weaknesses", icon: AlertTriangle, items: analysis.weaknesses ?? [] },
    {
      key: "opportunities",
      title: "Opportunities",
      icon: Lightbulb,
      items: analysis.opportunities ?? [],
    },
  ];

  const recommendation = reported
    ? display(reported.recommendation)
    : String(analysis.recommendation || risk.recommendation);
  const confidence = Number.isFinite(Number(analysis.confidence)) && Number(analysis.confidence) > 0
    ? Number(analysis.confidence)
    : risk.confidence;
  const riskLevel = reported
    ? display(reported.riskLevel)
    : analysis.riskLevel
      ? String(analysis.riskLevel)
      : risk.level;
  const summary = reported ? reported.summary : analysis.summary;


  return (
    <div className="space-y-5">
      <div className="surface-panel p-7">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <p className="numeric text-xs uppercase tracking-[0.22em] text-muted-foreground">
              Recommendation · {scenarioLabel}
            </p>
            <h2
              className={cn(
                "font-display mt-3 text-4xl",
                RECOMMENDATION_TONE[recommendation] ?? "text-foreground",
              )}
            >
              {recommendation}
            </h2>
            {!reported ? (
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">{risk.headline}</p>
            ) : null}
          </div>

          <div className="flex gap-8">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Confidence</p>
              <p className="numeric mt-1 text-3xl">
                {reported && !(Number(analysis.confidence) > 0)
                  ? NOT_AVAILABLE
                  : `${Math.round(confidence > 1 ? confidence : confidence * 100)}%`}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Risk level</p>
              <p className="numeric mt-1 text-3xl capitalize">{riskLevel}</p>
            </div>
            {!reported ? (
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Health score</p>
                <p className="numeric mt-1 text-3xl">{Math.round(risk.score)}</p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-6 border-t border-border pt-6">
          <p className="eyebrow">Executive summary</p>
          <p
            className={cn(
              "mt-3 text-[15px] leading-relaxed",
              summary ? "text-foreground/90" : "text-muted-foreground",
            )}
          >
            {summary || `${NOT_AVAILABLE} — the current analysis did not return an executive summary.`}
          </p>
        </div>

        {analysis.reasoning && analysis.reasoning !== summary ? (
          <p className="mt-6 border-t border-border pt-6 text-[15px] leading-relaxed text-foreground/90">
            {analysis.reasoning}
          </p>
        ) : null}
      </div>

      {!reported ? (
        <div className="surface-panel p-6">
          <h3 className="text-lg">What is driving the read</h3>
          <div className="mt-5 space-y-4">
            {risk.factors.map((f) => (
              <div key={f.key}>
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-sm text-foreground">{f.label}</p>
                  <span className="numeric text-sm text-muted-foreground">{f.value}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-raised">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      f.verdict === "strength"
                        ? "bg-signal"
                        : f.verdict === "watch"
                          ? "bg-brass"
                          : "bg-destructive",
                    )}
                    style={{ width: `${Math.max(3, Math.round(f.score))}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{f.note}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}


      <div className="grid gap-4 lg:grid-cols-3">
        {groups.map((g) => (
          <div key={g.key} className="surface-panel p-6">
            <div className="flex items-center gap-2">
              <g.icon className="size-4 text-primary" />
              <h3 className="text-base">{g.title}</h3>
            </div>
            <ul className="mt-4 space-y-4">
              {g.items.length === 0 ? (
                <li className="text-sm text-muted-foreground">Nothing captured yet.</li>
              ) : (
                g.items.map((i, idx) => (
                  <li key={`${g.key}-${idx}`}>
                    <p className="text-sm text-foreground">{i.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{i.detail}</p>
                  </li>
                ))
              )}
            </ul>
          </div>
        ))}
      </div>

      {(analysis.watchItems?.length || analysis.nextSteps?.length) ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {[
            { title: "Watch items", items: analysis.watchItems ?? [] },
            { title: "Next steps", items: analysis.nextSteps ?? [] },
          ].map((b) => (
            <div key={b.title} className="surface-panel p-6">
              <div className="flex items-center gap-2">
                <TrendingUp className="size-4 text-primary" />
                <h3 className="text-base">{b.title}</h3>
              </div>
              <ul className="mt-4 space-y-2.5">
                {(b.items as string[]).map((t, i) => (
                  <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                    <span className="numeric text-primary">{String(i + 1).padStart(2, "0")}</span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}

      {analysis.dataNotes?.length ? (
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Assumptions used</p>
          <ul className="mt-3 space-y-1.5">
            {(analysis.dataNotes as string[]).map((n, i) => (
              <li key={i} className="text-xs leading-relaxed text-muted-foreground">
                • {n}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
