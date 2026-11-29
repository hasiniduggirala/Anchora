import { AlertOctagon, AlertTriangle, ShieldCheck } from "lucide-react";
import type { RiskFlag } from "@/lib/webhook-mapping";
import { cn } from "@/lib/utils";

const TONE: Record<RiskFlag["severity"], { label: string; chip: string; icon: typeof ShieldCheck; bar: string }> = {
  high: {
    label: "High",
    chip: "bg-destructive/10 text-destructive border-destructive/25",
    icon: AlertOctagon,
    bar: "bg-destructive/70",
  },
  medium: {
    label: "Medium",
    chip: "bg-brass/15 text-brass border-brass/30",
    icon: AlertTriangle,
    bar: "bg-brass/70",
  },
  low: {
    label: "Low",
    chip: "bg-signal/10 text-signal border-signal/25",
    icon: ShieldCheck,
    bar: "bg-signal/70",
  },
};

export function RiskFlags({ flags }: { flags: RiskFlag[] }) {
  if (!flags.length) return null;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {flags.map((f, i) => {
        const tone = TONE[f.severity];
        return (
          <article
            key={`${f.rule}-${i}`}
            className="card-hover relative overflow-hidden rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-soft)]"
          >
            <span className={cn("absolute inset-y-0 left-0 w-1", tone.bar)} />
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <tone.icon className="mt-0.5 size-4 text-muted-foreground" />
                <h4 className="text-base leading-snug text-foreground">{f.rule}</h4>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-[0.65rem] uppercase tracking-[0.16em]",
                  tone.chip,
                )}
              >
                {tone.label}
              </span>
            </div>
            {f.reason ? (
              <p className="mt-3 pl-7 text-sm leading-relaxed text-muted-foreground">{f.reason}</p>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
