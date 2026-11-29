import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  computeOm,
  deriveVerdict,
  money,
  pct,
  text,
  type Om,
  type OmLevers,
} from "@/lib/om-model";
import { cn } from "@/lib/utils";

export type SavedOmScenario = { id: string; name: string; adjustments: OmLevers };

const ROWS: {
  label: string;
  read: (c: ReturnType<typeof computeOm>) => number | null;
  fmt: (n: number | null) => string;
  higherIsBetter: boolean;
}[] = [
  { label: "Gross revenue", read: (c) => c.grossRevenue, fmt: (n) => money(n), higherIsBetter: true },
  { label: "Operating expenses", read: (c) => c.operatingExpenses, fmt: (n) => money(n), higherIsBetter: false },
  { label: "NOI", read: (c) => c.noi, fmt: (n) => money(n), higherIsBetter: true },
  { label: "Expense ratio", read: (c) => c.expenseRatioPct, fmt: (n) => pct(n, 1), higherIsBetter: false },
  { label: "Cap rate", read: (c) => c.capRatePct, fmt: (n) => pct(n, 2), higherIsBetter: true },
  { label: "Occupancy", read: (c) => c.occupancyPct, fmt: (n) => pct(n, 1), higherIsBetter: true },
];

export function OmCompare({
  om,
  saved,
  onRemove,
  onApply,
}: {
  om: Om;
  saved: SavedOmScenario[];
  onRemove: (id: string) => void;
  onApply: (s: SavedOmScenario) => void;
}) {
  if (!saved.length) {
    return (
      <div className="surface-panel p-8 text-sm text-muted-foreground">
        Save assumptions from the What-if studio and they appear here side by side.
      </div>
    );
  }

  const cols = saved.map((s) => ({
    scenario: s,
    computed: computeOm(om, s.adjustments),
    verdict: deriveVerdict(om, computeOm(om, s.adjustments), s.adjustments),
  }));

  return (
    <div className="surface-panel overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="px-5 py-4 text-left text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
              Metric
            </th>
            {cols.map((c) => (
              <th key={c.scenario.id} className="px-5 py-4 text-left">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onApply(c.scenario)}
                    className="font-display text-base text-foreground underline-offset-4 hover:underline"
                  >
                    {c.scenario.name}
                  </button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${c.scenario.name}`}
                    onClick={() => onRemove(c.scenario.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => {
            const values = cols.map((c) => row.read(c.computed));
            const present = values.filter((v): v is number => v !== null);
            const best = present.length
              ? row.higherIsBetter
                ? Math.max(...present)
                : Math.min(...present)
              : null;
            return (
              <tr key={row.label} className="border-b border-border/60 last:border-0">
                <td className="px-5 py-3 text-muted-foreground">{row.label}</td>
                {values.map((v, i) => (
                  <td
                    key={i}
                    className={cn(
                      "numeric px-5 py-3",
                      v === null
                        ? "text-muted-foreground"
                        : best !== null && v === best && present.length > 1
                          ? "text-signal"
                          : "text-foreground",
                    )}
                  >
                    {row.fmt(v)}
                  </td>
                ))}
              </tr>
            );
          })}
          <tr>
            <td className="px-5 py-3 text-muted-foreground">Recommendation</td>
            {cols.map((c) => (
              <td key={c.scenario.id} className="px-5 py-3 text-foreground">
                {text(c.verdict.recommendation)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
