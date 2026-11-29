import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  computeMetrics,
  fmtMoney,
  fmtPct,
  projectHold,
  type Adjustments,
  type Financials,
} from "@/lib/risk-engine";
import { cn } from "@/lib/utils";

export type SavedScenario = {
  id: string;
  name: string;
  adjustments: Adjustments;
};

const ROWS: {
  label: string;
  get: (v: ReturnType<typeof rowValues>) => number;
  format: (n: number) => string;
  good: 1 | -1;
}[] = [
  { label: "Purchase price", get: (v) => v.m.purchasePrice, format: (n) => fmtMoney(n), good: -1 },
  { label: "Occupancy", get: (v) => v.m.occupancy, format: (n) => fmtPct(n, 1), good: 1 },
  { label: "NOI", get: (v) => v.m.noi, format: (n) => fmtMoney(n), good: 1 },
  { label: "Cap rate", get: (v) => v.m.capRate, format: (n) => fmtPct(n, 2), good: 1 },
  { label: "DSCR", get: (v) => v.m.dscr, format: (n) => `${n.toFixed(2)}x`, good: 1 },
  { label: "Cash flow", get: (v) => v.m.cashFlow, format: (n) => fmtMoney(n), good: 1 },
  { label: "Cash-on-cash", get: (v) => v.m.cashOnCash, format: (n) => fmtPct(n, 2), good: 1 },
  { label: "Exit cap", get: (v) => v.p.exitCapRate, format: (n) => fmtPct(n, 2), good: -1 },
  { label: "Projected IRR", get: (v) => v.p.irr, format: (n) => fmtPct(n, 1), good: 1 },
  {
    label: "Equity multiple",
    get: (v) => v.p.equityMultiple,
    format: (n) => `${n.toFixed(2)}x`,
    good: 1,
  },
];

function rowValues(financials: Financials, adjustments: Adjustments) {
  const m = computeMetrics(financials, adjustments);
  return { m, p: projectHold(financials, adjustments, m) };
}

export function ScenarioCompare({
  financials,
  saved,
  onRemove,
  onApply,
}: {
  financials: Financials;
  saved: SavedScenario[];
  onRemove: (id: string) => void;
  onApply: (s: SavedScenario) => void;
}) {
  if (saved.length === 0) {
    return (
      <div className="surface-panel p-10 text-center">
        <h3 className="font-display text-2xl">Nothing to compare yet</h3>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          Set assumptions in the what-if studio and save them as Current, Optimistic, Conservative or
          Aggressive. Saved scenarios line up side by side here.
        </p>
      </div>
    );
  }

  const columns = saved.map((s) => ({ scenario: s, values: rowValues(financials, s.adjustments) }));

  return (
    <div className="surface-panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="w-48 px-6 py-5 text-left text-[0.65rem] font-normal uppercase tracking-[0.16em] text-muted-foreground">
                Metric
              </th>
              {columns.map((c) => (
                <th key={c.scenario.id} className="px-6 py-5 text-left align-top">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onApply(c.scenario)}
                      className="font-display text-lg leading-tight text-foreground transition-colors hover:text-primary"
                    >
                      {c.scenario.name}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${c.scenario.name}`}
                      onClick={() => onRemove(c.scenario.id)}
                      className="text-muted-foreground transition-colors hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => {
              const values = columns.map((c) => row.get(c.values));
              const best = row.good === 1 ? Math.max(...values) : Math.min(...values);
              const spread = Math.max(...values) - Math.min(...values);

              return (
                <tr key={row.label} className="border-b border-border/60 last:border-0">
                  <td className="px-6 py-4 text-muted-foreground">{row.label}</td>
                  {values.map((v, i) => (
                    <td key={columns[i].scenario.id} className="px-6 py-4">
                      <span
                        className={cn(
                          "numeric",
                          spread > 0 && v === best && "rounded-md bg-signal/12 px-2 py-1 text-signal",
                        )}
                      >
                        {row.format(v)}
                      </span>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-4">
        <p className="text-xs text-muted-foreground">
          Highlighted values are the strongest across saved scenarios. Click a scenario name to load
          it back into the studio.
        </p>
        <Button variant="ghost" size="sm" onClick={() => onApply(saved[0])}>
          Load {saved[0].name}
        </Button>
      </div>
    </div>
  );
}
