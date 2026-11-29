import { BookmarkPlus, Lock, RotateCcw } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import {
  leverAvailability,
  money,
  pct,
  text,
  type Om,
  type OmComputed,
  type OmLevers,
  type OmVerdict,
} from "@/lib/om-model";
import { cn } from "@/lib/utils";

type Control = {
  key: keyof OmLevers;
  label: string;
  min: number;
  max: number;
  step: number;
  suffix: string;
  requires: string;
  describe: (v: number, om: Om, c: OmComputed) => string;
};

const CONTROLS: Control[] = [
  {
    key: "pricePct",
    label: "Purchase price",
    min: -25,
    max: 15,
    step: 0.5,
    suffix: "%",
    requires: "an asking price",
    describe: (_v, _om, c) => money(c.askingPrice),
  },
  {
    key: "occupancyPts",
    label: "Occupancy",
    min: -15,
    max: 15,
    step: 0.5,
    suffix: " pts",
    requires: "a reported occupancy",
    describe: (_v, _om, c) => pct(c.occupancyPct, 1),
  },
  {
    key: "rentPct",
    label: "In-place rent",
    min: -15,
    max: 25,
    step: 0.5,
    suffix: "%",
    requires: "rent or gross revenue",
    describe: (_v, _om, c) =>
      c.averageRent !== null ? `${money(c.averageRent)} / unit / month` : money(c.grossRevenue),
  },
  {
    key: "opexPct",
    label: "Operating expenses",
    min: -25,
    max: 25,
    step: 0.5,
    suffix: "%",
    requires: "operating expenses",
    describe: (_v, _om, c) => `${money(c.operatingExpenses)} per year`,
  },
  {
    key: "rentGrowthPct",
    label: "Annual rent growth",
    min: -3,
    max: 10,
    step: 0.25,
    suffix: "%",
    requires: "an NOI or revenue base",
    describe: (_v, _om, c) =>
      c.noiSeries?.length
        ? `Year ${c.noiSeries.length} NOI ${money(c.noiSeries[c.noiSeries.length - 1]!.noi)}`
        : "Projection unavailable",
  },
  {
    key: "exitCapPts",
    label: "Exit cap rate shift",
    min: -1.5,
    max: 2,
    step: 0.05,
    suffix: " pts",
    requires: "a price and an NOI",
    describe: (v, _om, c) =>
      c.capRatePct !== null ? `${(c.capRatePct + v).toFixed(2)}% exit cap` : "Not Available",
  },
];

export function OmWhatIf({
  om,
  levers,
  computed,
  baseline,
  verdict,
  onChange,
  onReset,
  onSaveScenario,
}: {
  om: Om;
  levers: OmLevers;
  computed: OmComputed;
  baseline: OmComputed;
  verdict: OmVerdict;
  onChange: (l: OmLevers) => void;
  onReset: () => void;
  onSaveScenario?: () => void;
}) {
  const avail = leverAvailability(om);

  const live = [
    { label: "Gross revenue", value: money(computed.grossRevenue), before: baseline.grossRevenue, now: computed.grossRevenue },
    { label: "Operating expenses", value: money(computed.operatingExpenses), before: baseline.operatingExpenses, now: computed.operatingExpenses },
    { label: "NOI", value: money(computed.noi), before: baseline.noi, now: computed.noi },
    { label: "Expense ratio", value: pct(computed.expenseRatioPct, 1), before: baseline.expenseRatioPct, now: computed.expenseRatioPct },
    { label: "Cap rate", value: pct(computed.capRatePct, 2), before: baseline.capRatePct, now: computed.capRatePct },
    { label: "Occupancy", value: pct(computed.occupancyPct, 1), before: baseline.occupancyPct, now: computed.occupancyPct },
  ];

  return (
    <div className="surface-panel p-6 lg:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">What-if analysis</p>
          <h3 className="mt-2 font-display text-2xl">Move a lever, watch the deal answer</h3>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Baseline is the Offering Memorandum as underwritten. Levers that depend on data the
            document did not provide stay locked rather than defaulting to zero.
          </p>
        </div>
        <div className="flex gap-2">
          {onSaveScenario ? (
            <Button variant="outline" size="sm" onClick={onSaveScenario}>
              <BookmarkPlus className="size-4" /> Save scenario
            </Button>
          ) : null}
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw className="size-4" /> Reset to baseline
          </Button>
        </div>
      </div>

      <div className="mt-7 grid gap-x-10 gap-y-6 lg:grid-cols-2">
        {CONTROLS.map((c) => {
          const enabled = avail[c.key];
          const value = levers[c.key];
          return (
            <div key={c.key} className={cn(!enabled && "opacity-55")}>
              <div className="flex items-baseline justify-between">
                <label className="flex items-center gap-1.5 text-sm text-foreground">
                  {c.label}
                  {!enabled ? <Lock className="size-3 text-muted-foreground" /> : null}
                </label>
                <span className="numeric text-sm text-primary">
                  {enabled ? `${value > 0 ? "+" : ""}${value}${c.suffix}` : "Not Available"}
                </span>
              </div>
              <Slider
                className="mt-3"
                disabled={!enabled}
                min={c.min}
                max={c.max}
                step={c.step}
                value={[value]}
                onValueChange={([v]) => onChange({ ...levers, [c.key]: v as number })}
              />
              <p className="numeric mt-2 text-xs text-muted-foreground">
                {enabled
                  ? c.describe(value, om, computed)
                  : `Locked — the analysis did not return ${c.requires}.`}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 border-t border-border pt-6 sm:grid-cols-3 lg:grid-cols-6">
        {live.map((l) => {
          const moved =
            l.now !== null && l.before !== null && Math.abs(l.now - l.before) > Math.abs(l.before || 1) * 0.0005;
          return (
            <div key={l.label}>
              <p className="text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
                {l.label}
              </p>
              <p
                className={cn(
                  "numeric mt-1.5 text-lg transition-all duration-300",
                  l.value === "Not Available" ? "text-muted-foreground" : moved ? "text-primary" : "text-foreground",
                )}
              >
                {l.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-2xl bg-surface-raised/70 px-5 py-4">
        <div>
          <p className="text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
            Recommendation
          </p>
          <p className="mt-1 font-display text-xl">{text(verdict.recommendation)}</p>
        </div>
        <div>
          <p className="text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">Risk</p>
          <p className="numeric mt-1 text-xl">{text(verdict.riskLevel)}</p>
        </div>
        <div className="min-w-[180px] flex-1">
          <div className="flex items-baseline justify-between">
            <p className="text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
              AI confidence
            </p>
            <span className="numeric text-sm">
              {verdict.confidence === null
                ? "Not Available"
                : `${Math.round(verdict.confidence > 1 ? verdict.confidence : verdict.confidence * 100)}%`}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-brass transition-all duration-500"
              style={{
                width: `${
                  verdict.confidence === null
                    ? 0
                    : Math.round(verdict.confidence > 1 ? verdict.confidence : verdict.confidence * 100)
                }%`,
              }}
            />
          </div>
        </div>
        <p className="w-full text-xs leading-relaxed text-muted-foreground">
          {verdict.adjusted
            ? `Re-read under your scenario — the analyst's baseline call was “${text(verdict.baselineRecommendation)}”.`
            : "Showing the analyst's original call. It only moves once you change a value the model can actually recompute."}
        </p>
      </div>
    </div>
  );
}
