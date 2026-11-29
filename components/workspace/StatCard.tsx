import { cn } from "@/lib/utils";
import { NA } from "@/lib/om-model";

export function StatCard({
  label,
  value,
  hint,
  tone,
  className,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "positive" | "negative" | "brass";
  className?: string;
}) {
  const unavailable = value === NA;
  return (
    <article
      className={cn(
        "card-hover rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-soft)]",
        className,
      )}
    >
      <p className="text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p
        className={cn(
          "numeric mt-3 truncate text-2xl transition-all duration-300",
          unavailable
            ? "text-muted-foreground"
            : tone === "positive"
              ? "text-signal"
              : tone === "negative"
                ? "text-destructive"
                : tone === "brass"
                  ? "text-brass"
                  : "text-foreground",
        )}
        title={value}
      >
        {value}
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        {unavailable ? "Not provided by the current analysis" : (hint ?? "")}
      </p>
    </article>
  );
}

export function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border bg-surface-raised/40 px-6 text-center">
      <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">{message}</p>
    </div>
  );
}
