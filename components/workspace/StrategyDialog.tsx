import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

export type ProfileDraft = {
  strategy: string;
  risk_tolerance: string;
  objective: string;
  horizon_years: number;
  target_markets: string;
};

const OPTIONS = {
  strategy: [
    { v: "core", l: "Core", d: "Stabilized, institutional-quality, low leverage" },
    { v: "core_plus", l: "Core plus", d: "Mostly stabilized with modest upside" },
    { v: "value_add", l: "Value-add", d: "Operational or physical repositioning" },
    { v: "opportunistic", l: "Opportunistic", d: "Distress, lease-up, heavy execution" },
  ],
  risk_tolerance: [
    { v: "conservative", l: "Conservative", d: "Coverage and downside first" },
    { v: "moderate", l: "Moderate", d: "Balanced risk for balanced return" },
    { v: "aggressive", l: "Aggressive", d: "Accept volatility for outsized upside" },
  ],
  objective: [
    { v: "cash_flow", l: "Current cash flow", d: "Distributions from day one" },
    { v: "balanced", l: "Balanced", d: "Yield plus equity growth" },
    { v: "appreciation", l: "Appreciation", d: "Maximize exit value" },
  ],
};

function ChoiceGrid({
  field,
  value,
  onChange,
}: {
  field: keyof typeof OPTIONS;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {OPTIONS[field].map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={cn(
            "rounded-xl border border-border bg-surface p-3.5 text-left transition-all hover:border-primary/50",
            value === o.v && "border-primary bg-primary/10 ring-1 ring-primary/40",
          )}
        >
          <p className="text-sm font-medium text-foreground">{o.l}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{o.d}</p>
        </button>
      ))}
    </div>
  );
}

export function StrategyDialog({
  open,
  onOpenChange,
  initial,
  onSave,
  saving,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial?: Partial<ProfileDraft> | null;
  onSave: (d: ProfileDraft) => void;
  saving?: boolean;
}) {
  const [draft, setDraft] = useState<ProfileDraft>({
    strategy: initial?.strategy ?? "value_add",
    risk_tolerance: initial?.risk_tolerance ?? "moderate",
    objective: initial?.objective ?? "balanced",
    horizon_years: initial?.horizon_years ?? 5,
    target_markets: initial?.target_markets ?? "",
  });

  const set = <K extends keyof ProfileDraft>(k: K, v: ProfileDraft[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Your investment mandate</DialogTitle>
          <DialogDescription>
            Every recommendation, risk weighting and scenario is tuned to how you actually invest.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-2">
          <div className="space-y-3">
            <Label>Strategy</Label>
            <ChoiceGrid field="strategy" value={draft.strategy} onChange={(v) => set("strategy", v)} />
          </div>
          <div className="space-y-3">
            <Label>Risk tolerance</Label>
            <ChoiceGrid
              field="risk_tolerance"
              value={draft.risk_tolerance}
              onChange={(v) => set("risk_tolerance", v)}
            />
          </div>
          <div className="space-y-3">
            <Label>Primary objective</Label>
            <ChoiceGrid
              field="objective"
              value={draft.objective}
              onChange={(v) => set("objective", v)}
            />
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Hold horizon</Label>
              <span className="numeric text-sm text-primary">{draft.horizon_years} years</span>
            </div>
            <Slider
              min={1}
              max={15}
              step={1}
              value={[draft.horizon_years]}
              onValueChange={([v]) => set("horizon_years", v)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="markets">Target markets (optional)</Label>
            <Input
              id="markets"
              placeholder="Sun Belt secondary markets, Texas triangle…"
              value={draft.target_markets}
              onChange={(e) => set("target_markets", e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button onClick={() => onSave(draft)} disabled={saving}>
            {saving ? "Saving…" : "Save mandate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
