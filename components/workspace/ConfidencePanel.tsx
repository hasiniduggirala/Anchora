import { Check, X } from "lucide-react";
import type { ConfidenceContributor, RiskAssessment } from "@/lib/risk-engine";
import { cn } from "@/lib/utils";

export function ConfidencePanel({
  risk,
  contributors,
}: {
  risk: RiskAssessment;
  contributors: ConfidenceContributor[];
}) {
  const pct = Math.round(risk.confidence);
  const circumference = 2 * Math.PI * 46;

  return (
    <div className="surface-panel p-6 lg:p-7">
      <p className="eyebrow">Confidence</p>
      <h3 className="mt-2 font-display text-2xl">How sure the analyst is</h3>

      <div className="mt-6 flex flex-wrap items-center gap-7">
        <div className="relative size-[116px] shrink-0">
          <svg viewBox="0 0 100 100" className="size-full -rotate-90">
            <circle cx="50" cy="50" r="46" fill="none" stroke="var(--color-border)" strokeWidth="6" />
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="var(--color-brass)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - pct / 100)}
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="numeric text-2xl">{pct}%</span>
            <span className="text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground">
              confident
            </span>
          </div>
        </div>

        <p className="min-w-[220px] flex-1 text-sm leading-relaxed text-muted-foreground">
          Confidence reflects how much of the underwriting rests on extracted evidence rather than
          assumption, and how consistently the risk factors agree. It is not a probability of
          returns — it is how much weight to put on this read.
        </p>
      </div>

      <ul className="mt-6 space-y-3 border-t border-border pt-5">
        {contributors.map((c) => (
          <li key={c.label} className="flex gap-3">
            <span
              className={cn(
                "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                c.met ? "bg-signal/15 text-signal" : "bg-destructive/10 text-destructive",
              )}
            >
              {c.met ? <Check className="size-3" /> : <X className="size-3" />}
            </span>
            <div>
              <p className="text-sm text-foreground">{c.label}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{c.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
