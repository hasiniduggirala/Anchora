import { StatCard } from "./StatCard";
import {
  money,
  pct,
  plain,
  text,
  verbatim,
  type Om,
  type OmComputed,
  type OmVerdict,
} from "@/lib/om-model";

/**
 * Financial dashboard — every card reads from the numeric fields returned by the
 * analysis. Missing values render "Not Available", never a fabricated zero.
 */
export function OmMetricGrid({
  om,
  computed,
  baseline,
  verdict,
}: {
  om: Om;
  computed: OmComputed;
  baseline: OmComputed;
  verdict: OmVerdict;
}) {
  const moved = (a: number | null, b: number | null) =>
    a !== null && b !== null && Math.abs(a - b) > Math.abs(b || 1) * 0.0005;

  const deltaHint = (now: number | null, before: number | null, fmt: (n: number | null) => string) =>
    moved(now, before) ? `${fmt(now! - before!)} vs. as underwritten` : "As underwritten";

  const cards = [
    {
      label: "Net operating income",
      value: computed.noi === null ? verbatim(om.text.noi, null, () => money(null)) : money(computed.noi),
      hint: deltaHint(computed.noi, baseline.noi, (n) => money(n)),
    },
    {
      label: "Gross revenue",
      value: money(computed.grossRevenue),
      hint: deltaHint(computed.grossRevenue, baseline.grossRevenue, (n) => money(n)),
    },
    {
      label: "Operating expenses",
      value: money(computed.operatingExpenses),
      hint: deltaHint(computed.operatingExpenses, baseline.operatingExpenses, (n) => money(n)),
    },
    {
      label: "Expense ratio",
      value: pct(computed.expenseRatioPct, 1),
      hint: "Operating expenses ÷ gross revenue",
    },
    {
      label: "Occupancy",
      value: computed.occupancyPct === null ? text(om.text.occupancy) : pct(computed.occupancyPct, 1),
      hint: deltaHint(computed.occupancyPct, baseline.occupancyPct, (n) => `${n!.toFixed(1)} pts`),
    },
    {
      label: "Average rent",
      value: money(computed.averageRent),
      hint: "Per unit, per month",
    },
    {
      label: "Units",
      value: computed.units === null ? text(om.text.units) : plain(computed.units),
      hint: "From the rent roll",
    },
    {
      label: "Cap rate",
      value: computed.capRatePct === null ? text(om.text.capRate) : pct(computed.capRatePct, 2),
      hint: "NOI ÷ purchase price",
    },
    {
      label: "Asking price",
      value: computed.askingPrice === null ? text(om.text.askingPrice) : money(computed.askingPrice),
      hint: deltaHint(computed.askingPrice, baseline.askingPrice, (n) => money(n)),
    },
    {
      label: "Price per unit",
      value: computed.pricePerUnit === null ? text(om.text.pricePerUnit) : money(computed.pricePerUnit),
      hint: "Purchase price ÷ units",
    },
    {
      label: "AI confidence",
      value: verdict.confidence === null ? text(null) : `${Math.round(verdict.confidence > 1 ? verdict.confidence : verdict.confidence * 100)}%`,
      hint: verdict.adjusted ? "Adjusted for your scenario" : "As returned by the analysis",
    },
    {
      label: "Risk level",
      value: text(verdict.riskLevel),
      hint: verdict.adjusted ? "Re-read under your scenario" : "As returned by the analysis",
    },
  ];

  const debtCards = computed.hasFinancing
    ? [
        { label: "Annual debt service", value: money(computed.annualDebtService), hint: "Modelled loan terms" },
        { label: "Levered cash flow", value: money(computed.cashFlow), hint: "NOI less debt service" },
        { label: "DSCR", value: computed.dscr === null ? text(null) : `${computed.dscr.toFixed(2)}x`, hint: "NOI ÷ debt service" },
        { label: "Cash-on-cash", value: pct(computed.cashOnCash, 2), hint: "Cash flow ÷ equity" },
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <StatCard key={c.label} {...c} />
        ))}
      </div>
      {debtCards.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {debtCards.map((c) => (
            <StatCard key={c.label} {...c} />
          ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-border bg-surface-raised/40 px-5 py-4 text-xs leading-relaxed text-muted-foreground">
          No debt terms were provided in this Offering Memorandum, so DSCR, levered cash flow,
          cash-on-cash return and equity multiple are not calculated.
        </p>
      )}
    </div>
  );
}
