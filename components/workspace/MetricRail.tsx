import { ArrowDownRight, ArrowUpRight, Info, Minus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { explainMetric, fmtMoney, fmtPct, type Metrics } from "@/lib/risk-engine";
import { display, NOT_AVAILABLE, type Reported } from "@/lib/webhook-mapping";
import { cn } from "@/lib/utils";

type Row = {
  key: keyof Metrics;
  label: string;
  format: (n: number) => string;
  goodDirection: 1 | -1;
  reportedKey?: keyof Reported;
};

const ROWS: Row[] = [
  { key: "noi", label: "Net operating income", format: (n) => fmtMoney(n), goodDirection: 1, reportedKey: "noi" },
  { key: "capRate", label: "Going-in cap rate", format: (n) => fmtPct(n, 2), goodDirection: 1, reportedKey: "capRate" },
  { key: "cashFlow", label: "Levered cash flow", format: (n) => fmtMoney(n), goodDirection: 1 },
  { key: "dscr", label: "DSCR", format: (n) => `${n.toFixed(2)}x`, goodDirection: 1 },
  { key: "cashOnCash", label: "Cash-on-cash", format: (n) => fmtPct(n, 2), goodDirection: 1 },
  { key: "occupancy", label: "Occupancy", format: (n) => fmtPct(n, 1), goodDirection: 1, reportedKey: "occupancy" },
  { key: "expenseRatio", label: "Expense ratio", format: (n) => fmtPct(n, 1), goodDirection: -1 },
  {
    key: "breakevenOccupancy",
    label: "Breakeven occupancy",
    format: (n) => fmtPct(n, 1),
    goodDirection: -1,
  },
  { key: "pricePerUnit", label: "Price per unit", format: (n) => fmtMoney(n), goodDirection: -1, reportedKey: "pricePerUnit" },
  { key: "purchasePrice", label: "Purchase price", format: (n) => fmtMoney(n), goodDirection: -1, reportedKey: "askingPrice" },
];

export function MetricRail({
  base,
  current,
  reported,
}: {
  base: Metrics;
  current: Metrics;
  reported?: Reported | null;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {ROWS.map((row) => {
        const now = current[row.key] as number;
        const before = base[row.key] as number;
        const delta = now - before;
        const meaningful = Math.abs(delta) > Math.abs(before) * 0.0005 && Math.abs(delta) > 0.001;
        const improving = delta * row.goodDirection > 0;
        const explainer = explainMetric(row.key, current);

        // When the analysis came from the document webhook, show only what it
        // actually returned — never a computed 0 / $0 / 0.00x placeholder.
        const reportedOnly = Boolean(reported);
        const reportedValue = reported && row.reportedKey ? reported[row.reportedKey] : null;
        const value = reportedOnly ? display(reportedValue) : row.format(now);
        const unavailable = value === NOT_AVAILABLE;

        return (
          <div
            key={row.key}
            className="card-hover group relative rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-soft)]"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
                {row.label}
              </p>
              {explainer && !reportedOnly ? (
                <Popover>
                  <PopoverTrigger
                    aria-label={`How ${row.label} is calculated`}
                    className="-m-1 rounded-full p-1 text-muted-foreground/60 opacity-0 transition-all hover:text-primary focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <Info className="size-3.5" />
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-80 space-y-3 text-xs leading-relaxed">
                    <div>
                      <p className="text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground">
                        How it's calculated
                      </p>
                      <p className="numeric mt-1 text-foreground">{explainer.formula}</p>
                    </div>
                    <div>
                      <p className="text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Source
                      </p>
                      <p className="mt-1 text-muted-foreground">{explainer.source}</p>
                    </div>
                    <div>
                      <p className="text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Why it matters
                      </p>
                      <p className="mt-1 text-muted-foreground">{explainer.why}</p>
                    </div>
                  </PopoverContent>
                </Popover>
              ) : null}
            </div>
            <p
              className={cn(
                "numeric mt-3 text-2xl transition-all duration-300",
                unavailable ? "text-muted-foreground" : "text-foreground",
              )}
            >
              {value}
            </p>
            {reportedOnly ? (
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {unavailable ? "Not provided by the current analysis" : "As reported in the document"}
              </p>
            ) : (
              <p
                className={cn(
                  "numeric mt-1.5 flex items-center gap-1 text-xs",
                  !meaningful
                    ? "text-muted-foreground"
                    : improving
                      ? "text-signal"
                      : "text-destructive",
                )}
              >
                {!meaningful ? (
                  <>
                    <Minus className="size-3" /> vs. as presented
                  </>
                ) : (
                  <>
                    {improving ? (
                      <ArrowUpRight className="size-3" />
                    ) : (
                      <ArrowDownRight className="size-3" />
                    )}
                    {row.format(Math.abs(delta))} {delta > 0 ? "higher" : "lower"}
                  </>
                )}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
