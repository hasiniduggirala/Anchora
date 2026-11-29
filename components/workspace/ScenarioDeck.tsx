import { Check, Loader2 } from "lucide-react";
import {
  computeMetrics,
  fmtMoney,
  fmtPct,
  ZERO_ADJUSTMENTS,
  type Financials,
  type Scenario,
} from "@/lib/risk-engine";
import { cn } from "@/lib/utils";

export function ScenarioDeck({
  scenarios,
  financials,
  selectedId,
  onSelect,
  pendingId,
}: {
  scenarios: Scenario[];
  financials: Financials;
  selectedId: string;
  onSelect: (s: Scenario) => void;
  pendingId?: string | null;
}) {
  const base = computeMetrics(financials, ZERO_ADJUSTMENTS);

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {scenarios.map((s) => {
        const m = computeMetrics(financials, s.adjustments);
        const noiDelta = m.noi - base.noi;
        const active = selectedId === s.id;

        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect(s)}
            className={cn(
              "surface-panel group relative overflow-hidden p-5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/50",
              active && "border-primary ring-1 ring-primary/40",
            )}
          >
            <div className="flex items-center justify-between">
              <span className="numeric text-[11px] uppercase tracking-[0.18em] text-primary">
                {s.tag}
              </span>
              {pendingId === s.id ? (
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
              ) : active ? (
                <Check className="size-4 text-primary" />
              ) : null}
            </div>

            <h3 className="mt-3 text-lg leading-snug">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.premise}</p>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground/80">{s.action}</p>

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">NOI</p>
                <p className="numeric mt-1 text-sm">{fmtMoney(m.noi)}</p>
                <p
                  className={cn(
                    "numeric text-[11px]",
                    noiDelta > 0 ? "text-signal" : noiDelta < 0 ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  {noiDelta === 0 ? "baseline" : `${noiDelta > 0 ? "+" : "−"}${fmtMoney(Math.abs(noiDelta))}`}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Cap</p>
                <p className="numeric mt-1 text-sm">{fmtPct(m.capRate, 2)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">DSCR</p>
                <p className="numeric mt-1 text-sm">{m.dscr.toFixed(2)}x</p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
