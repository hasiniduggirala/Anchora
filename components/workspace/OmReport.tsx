import { AlertTriangle, Lightbulb, ShieldCheck } from "lucide-react";
import { StatCard } from "./StatCard";
import { RiskFlags } from "./RiskFlags";
import { money, pct, plain, text, type Om, type OmComputed, type OmVerdict } from "@/lib/om-model";
import { cn } from "@/lib/utils";

const TONE: Record<string, string> = {
  pass: "text-destructive",
  renegotiate: "text-brass",
  "proceed with caution": "text-brass",
  proceed: "text-signal",
  "strong proceed": "text-signal",
  pursue: "text-signal",
};

export function OmReport({
  om,
  computed,
  verdict,
  scenarioLabel,
}: {
  om: Om;
  computed: OmComputed;
  verdict: OmVerdict;
  scenarioLabel: string;
}) {
  const confidence =
    verdict.confidence === null
      ? "Not Available"
      : `${Math.round(verdict.confidence > 1 ? verdict.confidence : verdict.confidence * 100)}%`;

  const primary = [
    { label: "Recommendation", value: text(verdict.recommendation) },
    { label: "Risk level", value: text(verdict.riskLevel) },
    { label: "AI confidence", value: confidence },
    { label: "Net operating income", value: computed.noi === null ? text(om.text.noi) : money(computed.noi) },
    { label: "Occupancy", value: computed.occupancyPct === null ? text(om.text.occupancy) : pct(computed.occupancyPct, 1) },
    { label: "Units", value: computed.units === null ? text(om.text.units) : plain(computed.units) },
    { label: "Average rent", value: money(computed.averageRent) },
    { label: "Year built", value: om.text.yearBuilt ?? (om.n.yearBuilt === null ? "Not Available" : plain(om.n.yearBuilt)) },
  ];

  const groups = [
    { key: "strengths", title: "Strengths", icon: ShieldCheck, items: om.strengths },
    { key: "weaknesses", title: "Weaknesses", icon: AlertTriangle, items: om.weaknesses },
    { key: "opportunities", title: "Opportunities", icon: Lightbulb, items: om.opportunities },
  ];

  const rec = (verdict.recommendation ?? "").toLowerCase();
  const modified = scenarioLabel !== "As underwritten";

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Investment recommendation · {scenarioLabel}</p>
        <h2
          className={cn("mt-3 font-display text-4xl md:text-5xl", TONE[rec] ?? "text-foreground")}
        >
          {text(verdict.recommendation)}
        </h2>
        {verdict.adjusted ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Adjusted for your scenario. The analyst's baseline call was “{text(verdict.baselineRecommendation)}”.
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {primary.map((c) => (
          <StatCard key={c.label} label={c.label} value={c.value} hint="From this analysis" />
        ))}
      </div>

      <div className="surface-panel p-7">
        <p className="eyebrow">Executive summary — as underwritten</p>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {modified
            ? "This summary reflects the original Offering Memorandum baseline. It is not regenerated for your scenario — the scenario-specific recommendation, risk level and metrics are shown above and take precedence."
            : "This summary reflects the original Offering Memorandum as underwritten."}
        </p>
        <p
          className={cn(
            "mt-4 text-[15px] leading-relaxed",
            om.text.summary ? "text-foreground/90" : "text-muted-foreground",
          )}
        >
          {om.text.summary ??
            "Not Available — the current analysis did not return an executive summary for this Offering Memorandum."}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {groups.map((g) => (
          <div key={g.key} className="surface-panel p-6">
            <div className="flex items-center gap-2">
              <g.icon className="size-4 text-primary" />
              <h3 className="text-base">{g.title}</h3>
            </div>
            {g.items.length ? (
              <ul className="mt-4 space-y-4">
                {g.items.map((i, idx) => (
                  <li key={`${g.key}-${idx}`}>
                    <p className="text-sm text-foreground">{i.title}</p>
                    {i.detail ? (
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{i.detail}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                None returned by the current analysis.
              </p>
            )}
          </div>
        ))}
      </div>

      <section>
        <p className="eyebrow">Risk flags</p>
        <h3 className="mt-3 text-2xl">What the analyst flagged</h3>
        <div className="mt-6">
          {om.riskFlags.length ? (
            <RiskFlags flags={om.riskFlags} />
          ) : (
            <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted-foreground shadow-[var(--shadow-soft)]">
              The current analysis returned no risk flags for this deal.
            </div>
          )}
        </div>
      </section>

      {om.nextSteps.length ? (
        <div className="surface-panel p-6">
          <h3 className="text-base">Recommended next steps</h3>
          <ol className="mt-4 space-y-3 text-sm text-muted-foreground">
            {om.nextSteps.map((s, i) => (
              <li key={s} className="flex gap-3">
                <span className="numeric text-primary">0{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
