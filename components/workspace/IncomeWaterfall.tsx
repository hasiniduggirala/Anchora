import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtMoney, type Metrics } from "@/lib/risk-engine";

export function IncomeWaterfall({ base, current }: { base: Metrics; current: Metrics }) {
  const data = [
    { name: "EGI", asPresented: base.effectiveGrossIncome, scenario: current.effectiveGrossIncome },
    { name: "OpEx", asPresented: base.operatingExpenses, scenario: current.operatingExpenses },
    { name: "NOI", asPresented: base.noi, scenario: current.noi },
    { name: "Debt", asPresented: base.annualDebtService, scenario: current.annualDebtService },
    { name: "Cash flow", asPresented: base.cashFlow, scenario: current.cashFlow },
  ];

  return (
    <div className="surface-panel p-6">
      <h3 className="text-lg">Income bridge</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Where the money goes under the current scenario versus the deal as presented.
      </p>
      <div className="mt-6 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="name"
              stroke="var(--muted-foreground)"
              tickLine={false}
              axisLine={false}
              fontSize={12}
            />
            <YAxis
              stroke="var(--muted-foreground)"
              tickLine={false}
              axisLine={false}
              fontSize={11}
              tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-raised)" }}
              contentStyle={{
                background: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                color: "var(--popover-foreground)",
                fontSize: 12,
              }}
              formatter={(v: number, n: string) => [
                fmtMoney(v),
                n === "asPresented" ? "As presented" : "Scenario",
              ]}
            />
            <Bar dataKey="asPresented" fill="var(--muted-foreground)" radius={[4, 4, 0, 0]} opacity={0.45} />
            <Bar dataKey="scenario" radius={[4, 4, 0, 0]}>
              {data.map((d) => (
                <Cell
                  key={d.name}
                  fill={
                    d.name === "OpEx" || d.name === "Debt" ? "var(--brass)" : "var(--signal)"
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
