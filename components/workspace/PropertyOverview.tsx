import { Building2, CalendarDays, Coins, Gauge, Landmark, MapPin, Percent, Users } from "lucide-react";
import { fmtMoney, fmtPct, type Metrics } from "@/lib/risk-engine";
import { display, NOT_AVAILABLE, type Reported } from "@/lib/webhook-mapping";

function val(v: unknown, fallback = NOT_AVAILABLE) {
  return v === null || v === undefined || v === "" ? fallback : String(v);
}

export function PropertyOverview({
  property,
  metrics,
  reported,
}: {
  property: Record<string, any>;
  metrics: Metrics;
  reported?: Reported | null;
}) {
  const cards = reported
    ? [
        { icon: Building2, label: "Property", value: display(reported.propertyName) },
        { icon: MapPin, label: "Location", value: display(reported.location) },
        { icon: Users, label: "Units", value: display(reported.units) },
        { icon: CalendarDays, label: "Year built", value: display(reported.yearBuilt) },
        { icon: Gauge, label: "Occupancy", value: display(reported.occupancy) },
        { icon: Coins, label: "Net operating income", value: display(reported.noi) },
        { icon: Percent, label: "Cap rate", value: display(reported.capRate) },
        { icon: Landmark, label: "Price per unit", value: display(reported.pricePerUnit) },
        { icon: Landmark, label: "Asking price", value: display(reported.askingPrice) },
      ]
    : [
        { icon: Building2, label: "Property", value: val(property.name ?? property.propertyName) },
        {
          icon: MapPin,
          label: "Location",
          value: [property.city, property.state].filter(Boolean).join(", ") || val(property.address),
        },
        { icon: Users, label: "Units", value: val(property.units) },
        { icon: CalendarDays, label: "Year built", value: val(property.yearBuilt) },
        { icon: Gauge, label: "Occupancy", value: fmtPct(metrics.occupancy, 1) },
        { icon: Coins, label: "Net operating income", value: fmtMoney(metrics.noi) },
        { icon: Percent, label: "Cap rate", value: fmtPct(metrics.capRate, 2) },
        { icon: Landmark, label: "Price per unit", value: fmtMoney(metrics.pricePerUnit) },
        { icon: Landmark, label: "Asking price", value: fmtMoney(metrics.purchasePrice) },
      ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => (
        <article
          key={c.label}
          className="card-hover rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-soft)]"
        >
          <c.icon className="size-4 text-primary" />
          <p
            className={`numeric mt-5 truncate text-2xl ${
              c.value === NOT_AVAILABLE ? "text-muted-foreground" : "text-foreground"
            }`}
            title={c.value}
          >
            {c.value}
          </p>
          <p className="mt-2 text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
            {c.label}
          </p>
        </article>
      ))}
    </div>
  );
}
