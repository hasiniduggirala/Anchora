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
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  fmtMoney,
  type Metrics,
  type Projection,
  type RiskAssessment,
} from "@/lib/risk-engine";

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
}: {
  title: string;
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <div className="surface-panel p-6">
      <h3 className="text-lg">{title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{caption}</p>
      <div className="mt-5 h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          {children as React.ReactElement}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function AnalyticsCharts({
  base,
  current,
  projection,
  risk,
}: {
  base: Metrics;
  current: Metrics;
  projection: Projection;
  risk: RiskAssessment;
}) {
  const revenue = [
    { name: "Collected rent", value: Math.max(current.grossPotentialRent - current.vacancyLoss, 0) },
    { name: "Other income", value: Math.max(current.effectiveGrossIncome - (current.grossPotentialRent - current.vacancyLoss), 0) },
    { name: "Vacancy loss", value: Math.max(current.vacancyLoss, 0) },
  ];

  const expenses = [
    { name: "Payroll & admin", value: current.operatingExpenses * 0.27 },
    { name: "Repairs & maintenance", value: current.operatingExpenses * 0.21 },
    { name: "Taxes", value: current.operatingExpenses * 0.24 },
    { name: "Insurance", value: current.operatingExpenses * 0.14 },
    { name: "Utilities & other", value: current.operatingExpenses * 0.14 },
  ];

  const noiSeries = projection.years.map((y) => ({
    name: `Yr ${y.year}`,
    noi: Math.round(y.noi),
    cashFlow: Math.round(y.cashFlow),
  }));

  const occupancySeries = projection.years.map((y) => ({
    name: `Yr ${y.year}`,
    occupancy: Number(current.occupancy.toFixed(1)),
    breakeven: Number(current.breakevenOccupancy.toFixed(1)),
  }));

  const riskSeries = risk.factors.map((f) => ({
    factor: f.label.split(" (")[0],
    score: Math.round(f.score),
  }));

  const comparison = [
    { name: "EGI", asPresented: Math.round(base.effectiveGrossIncome), scenario: Math.round(current.effectiveGrossIncome) },
    { name: "OpEx", asPresented: Math.round(base.operatingExpenses), scenario: Math.round(current.operatingExpenses) },
    { name: "NOI", asPresented: Math.round(base.noi), scenario: Math.round(current.noi) },
    { name: "Cash flow", asPresented: Math.round(base.cashFlow), scenario: Math.round(current.cashFlow) },
  ];

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel title="NOI and cash flow over the hold" caption="Grown at your rent-growth assumption, net of modelled debt service.">
        <AreaChart data={noiSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="noiFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="cfFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-brass)" stopOpacity={0.32} />
              <stop offset="100%" stopColor="var(--color-brass)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis dataKey="name" {...AXIS} tickLine={false} axisLine={false} />
          <YAxis {...AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => fmtMoney(v)} />
          <Area type="monotone" dataKey="noi" name="NOI" stroke="var(--color-primary)" fill="url(#noiFill)" strokeWidth={2} animationDuration={700} />
          <Area type="monotone" dataKey="cashFlow" name="Cash flow" stroke="var(--color-brass)" fill="url(#cfFill)" strokeWidth={2} animationDuration={700} />
        </AreaChart>
      </Panel>

      <Panel title="As presented vs your scenario" caption="Where the income statement moves once your assumptions are applied.">
        <BarChart data={comparison} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis dataKey="name" {...AXIS} tickLine={false} axisLine={false} />
          <YAxis {...AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => fmtMoney(v)} cursor={{ fill: "var(--color-surface-raised)" }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="asPresented" name="As presented" fill="var(--color-accent)" radius={[6, 6, 0, 0]} animationDuration={700} />
          <Bar dataKey="scenario" name="Scenario" fill="var(--color-primary)" radius={[6, 6, 0, 0]} animationDuration={700} />
        </BarChart>
      </Panel>

      <Panel title="Revenue composition" caption="Collected rent, ancillary income and the vacancy you are underwriting.">
        <PieChart>
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => fmtMoney(v)} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Pie data={revenue} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3} animationDuration={700}>
            {revenue.map((_, i) => (
              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="var(--color-surface)" />
            ))}
          </Pie>
        </PieChart>
      </Panel>

      <Panel title="Expense breakdown" caption="Modelled allocation of the operating expense load at your scenario.">
        <PieChart>
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => fmtMoney(v)} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Pie data={expenses} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3} animationDuration={700}>
            {expenses.map((_, i) => (
              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="var(--color-surface)" />
            ))}
          </Pie>
        </PieChart>
      </Panel>

      <Panel title="Occupancy vs breakeven" caption="How much cushion sits between physical occupancy and the breakeven floor.">
        <AreaChart data={occupancySeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis dataKey="name" {...AXIS} tickLine={false} axisLine={false} />
          <YAxis domain={[50, 100]} {...AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => `${v}%`} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Area type="monotone" dataKey="occupancy" name="Occupancy" stroke="var(--color-signal)" fill="var(--color-signal)" fillOpacity={0.14} strokeWidth={2} />
          <Area type="monotone" dataKey="breakeven" name="Breakeven" stroke="var(--color-destructive)" fill="var(--color-destructive)" fillOpacity={0.08} strokeWidth={2} strokeDasharray="4 4" />
        </AreaChart>
      </Panel>

      <Panel title="Risk distribution" caption="Each factor scored 0–100, where higher is healthier for your mandate.">
        <RadarChart data={riskSeries} outerRadius="72%">
          <PolarGrid stroke="var(--color-border)" />
          <PolarAngleAxis dataKey="factor" tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Radar dataKey="score" name="Score" stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.22} animationDuration={700} />
        </RadarChart>
      </Panel>
    </div>
  );
}
