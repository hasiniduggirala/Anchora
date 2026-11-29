import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyChart } from "./StatCard";
import { money, type Om, type OmComputed } from "@/lib/om-model";

const AXIS = { stroke: "var(--color-muted-foreground)", fontSize: 11 };
const TOOLTIP_STYLE = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  borderRadius: "0.75rem",
  fontSize: "0.8rem",
  boxShadow: "var(--shadow-soft)",
} as const;

const PIE_COLORS = [
  "var(--color-primary)",
  "var(--color-brass)",
  "var(--color-accent)",
  "var(--color-signal)",
  "var(--color-muted-foreground)",
];

function Panel({
  title,
  caption,
  children,
  print,
}: {
  title: string;
  caption: string;
  children: React.ReactNode;
  print?: boolean;
}) {
  return (
    <div className="surface-panel p-6">
      <h3 className="text-lg">{title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{caption}</p>
      <div className="mt-5 h-[240px]">
        {print ? (
          children
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {children as React.ReactElement}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

export function OmCharts({
  om,
  computed,
  baseline,
}: {
  om: Om;
  computed: OmComputed;
  baseline: OmComputed;
}) {
  const noiSeries = (computed.noiSeries ?? []).map((y) => ({ name: `Yr ${y.year}`, noi: y.noi }));

  const comparison = [
    { key: "Gross revenue", base: baseline.grossRevenue, now: computed.grossRevenue },
    { key: "Operating expenses", base: baseline.operatingExpenses, now: computed.operatingExpenses },
    { key: "NOI", base: baseline.noi, now: computed.noi },
  ]
    .filter((r) => r.base !== null && r.now !== null)
    .map((r) => ({ name: r.key, underwritten: Math.round(r.base!), scenario: Math.round(r.now!) }));

  const revenue = [
    { name: "Collected rent", value: computed.collectedRent },
    { name: "Other income", value: computed.otherIncome },
    { name: "Vacancy loss", value: computed.vacancyLoss },
  ].filter((r) => r.value !== null && r.value > 0) as { name: string; value: number }[];

  const expenses = om.expenseCategories;

  const bridge = [
    { name: "Gross revenue", value: computed.grossRevenue },
    { name: "Operating expenses", value: computed.operatingExpenses === null ? null : -computed.operatingExpenses },
    { name: "NOI", value: computed.noi },
    ...(computed.hasFinancing
      ? [
          { name: "Debt service", value: computed.annualDebtService === null ? null : -computed.annualDebtService },
          { name: "Cash flow", value: computed.cashFlow },
        ]
      : []),
  ].filter((r) => r.value !== null) as { name: string; value: number }[];

  const occupancySeries =
    computed.occupancyPct !== null && computed.breakevenOccupancyPct !== null
      ? (computed.noiSeries ?? [{ year: 1, noi: 0 }]).map((y) => ({
          name: `Yr ${y.year}`,
          occupancy: Number(computed.occupancyPct!.toFixed(1)),
          breakeven: Number(computed.breakevenOccupancyPct!.toFixed(1)),
        }))
      : [];

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel
        title="NOI over the hold"
        caption="Projected using your annual rent-growth assumption against the underwritten expense load."
      >
        {noiSeries.length ? (
          <AreaChart data={noiSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="omNoiFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
            <XAxis dataKey="name" {...AXIS} tickLine={false} axisLine={false} />
            <YAxis {...AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => money(v)} />
            <Area
              type="monotone"
              dataKey="noi"
              name="NOI"
              stroke="var(--color-primary)"
              fill="url(#omNoiFill)"
              strokeWidth={2}
              animationDuration={700}
            />
          </AreaChart>
        ) : (
          <EmptyChart message="A hold projection needs an NOI or a revenue and expense base. The current analysis did not provide one." />
        )}
      </Panel>

      <Panel
        title="As underwritten vs your scenario"
        caption="Gross revenue, operating expenses and NOI side by side."
      >
        {comparison.length ? (
          <BarChart data={comparison} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
            <XAxis dataKey="name" {...AXIS} tickLine={false} axisLine={false} />
            <YAxis {...AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => money(v)} cursor={{ fill: "var(--color-surface-raised)" }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="underwritten" name="As underwritten" fill="var(--color-accent)" radius={[6, 6, 0, 0]} animationDuration={700} />
            <Bar dataKey="scenario" name="Your scenario" fill="var(--color-primary)" radius={[6, 6, 0, 0]} animationDuration={700} />
          </BarChart>
        ) : (
          <EmptyChart message="Revenue and expense figures were not returned, so there is nothing to compare yet." />
        )}
      </Panel>

      <Panel
        title="Revenue composition"
        caption="Collected rent, ancillary income and the vacancy carried in the underwriting."
      >
        {revenue.length >= 2 ? (
          <PieChart>
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => money(v)} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Pie data={revenue} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3} animationDuration={700}>
              {revenue.map((_, i) => (
                <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="var(--color-surface)" />
              ))}
            </Pie>
          </PieChart>
        ) : (
          <EmptyChart message="Collected rent, other income and vacancy loss were not broken out in this Offering Memorandum." />
        )}
      </Panel>

      <Panel title="Expense breakdown" caption="Operating expense categories as reported in the document.">
        {expenses.length ? (
          <PieChart>
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => money(v)} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Pie data={expenses} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3} animationDuration={700}>
              {expenses.map((_, i) => (
                <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="var(--color-surface)" />
              ))}
            </Pie>
          </PieChart>
        ) : (
          <EmptyChart message="Expense categories were not itemised in this analysis, so no allocation is shown. Only the total operating expense figure is available." />
        )}
      </Panel>

      <Panel title="Income bridge" caption="Gross revenue through to NOI — and cash flow when financing is present.">
        {bridge.length >= 2 ? (
          <BarChart data={bridge} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
            <XAxis dataKey="name" {...AXIS} tickLine={false} axisLine={false} />
            <YAxis {...AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => money(Math.abs(v))} cursor={{ fill: "var(--color-surface-raised)" }} />
            <Bar dataKey="value" name="Amount" radius={[6, 6, 0, 0]} animationDuration={700}>
              {bridge.map((r, i) => (
                <Cell key={i} fill={r.value < 0 ? "var(--color-brass)" : "var(--color-primary)"} />
              ))}
            </Bar>
          </BarChart>
        ) : (
          <EmptyChart message="An income bridge needs gross revenue and operating expenses. Those figures were not returned." />
        )}
      </Panel>

      <Panel title="Occupancy vs breakeven" caption="Cushion between physical occupancy and the breakeven floor.">
        {occupancySeries.length ? (
          <AreaChart data={occupancySeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
            <XAxis dataKey="name" {...AXIS} tickLine={false} axisLine={false} />
            <YAxis domain={[50, 100]} {...AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => `${v}%`} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Area type="monotone" dataKey="occupancy" name="Occupancy" stroke="var(--color-signal)" fill="var(--color-signal)" fillOpacity={0.14} strokeWidth={2} />
            <Area type="monotone" dataKey="breakeven" name="Breakeven" stroke="var(--color-destructive)" fill="var(--color-destructive)" fillOpacity={0.08} strokeWidth={2} strokeDasharray="4 4" />
          </AreaChart>
        ) : (
          <EmptyChart message="Breakeven occupancy needs debt terms, which this Offering Memorandum did not include. Occupancy alone is shown in the metrics above." />
        )}
      </Panel>
    </div>
  );
}
