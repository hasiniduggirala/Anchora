import { BookmarkPlus, RotateCcw } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import {
  fmtMoney,
  fmtPct,
  type Adjustments,
  type Financials,
  type Metrics,
  type Projection,
  type RiskAssessment,
} from "@/lib/risk-engine";
import { cn } from "@/lib/utils";

const CONTROLS: {
  key: keyof Adjustments;
  label: string;
  min: number;
  max: number;
  step: number;
  suffix: string;
  describe: (v: number, f: Financials, m: Metrics, p: Projection) => string;
}[] = [
  {
    key: "pricePct",
    label: "Purchase price",
    min: -25,
    max: 15,
    step: 0.5,
    suffix: "%",
    describe: (v, f) => fmtMoney(f.purchasePrice * (1 + v / 100)),
  },
  {
    key: "occupancyPts",
    label: "Occupancy",
    min: -15,
    max: 15,
    step: 0.5,
    suffix: " pts",
    describe: (v, f) =>
      `${Math.min(100, Math.max(0, f.occupancyPct + v)).toFixed(1)}% occupied · ${(
        100 - Math.min(100, Math.max(0, f.occupancyPct + v))
      ).toFixed(1)}% vacancy`,
  },
  {
    key: "rentPct",
    label: "In-place rent",
    min: -15,
    max: 25,
    step: 0.5,
    suffix: "%",
    describe: (v, f) => `${fmtMoney(f.avgMonthlyRent * (1 + v / 100))} / unit / month`,
  },
  {
    key: "opexPct",
    label: "Operating expenses",
    min: -25,
    max: 25,
    step: 0.5,
    suffix: "%",
    describe: (v, f) => `${fmtMoney(f.operatingExpensesAnnual * (1 + v / 100))} per year`,
  },
  {
    key: "rentGrowthPct",
    label: "Annual rent growth",
    min: -3,
    max: 10,
    step: 0.25,
    suffix: "%",
    describe: (_v, _f, _m, p) =>
      `Year ${p.years.length} NOI ${fmtMoney(p.years[p.years.length - 1]?.noi ?? 0)}`,
  },
  {
    key: "exitCapPts",
    label: "Exit cap rate shift",
    min: -1.5,
    max: 2,
    step: 0.05,
    suffix: " pts",
    describe: (_v, _f, _m, p) =>
      `${fmtPct(p.exitCapRate, 2)} exit cap · ${fmtMoney(p.exitValue)} residual value`,
  },
];

export function WhatIfStudio({
  financials,
  adjustments,
  metrics,
  projection,
  risk,
  onChange,
  onReset,
  onSaveScenario,
}: {
  financials: Financials;
  adjustments: Adjustments;
  metrics: Metrics;
  projection: Projection;
  risk: RiskAssessment;
  onChange: (a: Adjustments) => void;
  onReset: () => void;
  onSaveScenario?: () => void;
}) {
  const live = [
    { label: "NOI", value: fmtMoney(metrics.noi) },
    { label: "Cap rate", value: fmtPct(metrics.capRate, 2) },
    { label: "DSCR", value: `${metrics.dscr.toFixed(2)}x` },
    { label: "Cash flow", value: fmtMoney(metrics.cashFlow) },
    { label: "Projected IRR", value: fmtPct(projection.irr, 1) },
    { label: "Equity multiple", value: `${projection.equityMultiple.toFixed(2)}x` },
  ];

  return (
    <div className="surface-panel p-6 lg:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">What-if analysis</p>
          <h3 className="mt-2 font-display text-2xl">Move a lever, watch the deal answer</h3>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Every metric, chart, risk factor and recommendation recalculates as you drag — nothing
            reloads.
          </p>
        </div>
        <div className="flex gap-2">
          {onSaveScenario ? (
            <Button variant="outline" size="sm" onClick={onSaveScenario}>
              <BookmarkPlus className="size-4" /> Save scenario
            </Button>
          ) : null}
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw className="size-4" /> Reset
          </Button>
        </div>
      </div>

      <div className="mt-7 grid gap-x-10 gap-y-6 lg:grid-cols-2">
        {CONTROLS.map((c) => {
          const value = adjustments[c.key];
          return (
            <div key={c.key}>
              <div className="flex items-baseline justify-between">
                <label className="text-sm text-foreground">{c.label}</label>
                <span className="numeric text-sm text-primary">
                  {value > 0 ? "+" : ""}
                  {value}
                  {c.suffix}
                </span>
              </div>
              <Slider
                className="mt-3"
                min={c.min}
                max={c.max}
                step={c.step}
                value={[value]}
                onValueChange={([v]) => onChange({ ...adjustments, [c.key]: v })}
              />
              <p className="numeric mt-2 text-xs text-muted-foreground">
                {c.describe(value, financials, metrics, projection)}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 border-t border-border pt-6 sm:grid-cols-3 lg:grid-cols-6">
        {live.map((l) => (
          <div key={l.label}>
            <p className="text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
              {l.label}
            </p>
            <p className="numeric mt-1.5 text-lg transition-all duration-300">{l.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-2xl bg-surface-raised/70 px-5 py-4">
        <div>
          <p className="text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
            Recommendation
          </p>
          <p
            className={cn(
              "mt-1 font-display text-xl",
              risk.recommendation === "Pursue"
                ? "text-signal"
                : risk.recommendation === "Pass"
                  ? "text-destructive"
                  : "text-primary",
            )}
          >
            {risk.recommendation}
          </p>
        </div>
        <div>
          <p className="text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">Risk</p>
          <p className="numeric mt-1 text-xl">{risk.level}</p>
        </div>
        <div className="min-w-[180px] flex-1">
          <div className="flex items-baseline justify-between">
            <p className="text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
              AI confidence
            </p>
            <span className="numeric text-sm">{Math.round(risk.confidence)}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-brass transition-all duration-500"
              style={{ width: `${Math.round(risk.confidence)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
