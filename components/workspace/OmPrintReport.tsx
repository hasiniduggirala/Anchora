import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import { money, pct, plain, text, type Om, type OmComputed, type OmLevers, type OmVerdict } from "@/lib/om-model";

const CHART_W = 620;
const CHART_H = 200;

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-b border-neutral-300 py-1.5">
      <span className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">{label}</span>
      <span className="text-[13px] text-neutral-900">{value}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 break-inside-avoid">
      <h2 className="border-b-2 border-neutral-800 pb-1 font-display text-lg text-neutral-900">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/**
 * Print-only report. Hidden on screen; rendered by the browser's
 * "Save as PDF" flow triggered from the Export report button.
 */
export function OmPrintReport({
  dealName,
  om,
  computed,
  baseline,
  verdict,
  levers,
  scenarioLabel,
}: {
  dealName: string;
  om: Om;
  computed: OmComputed;
  baseline: OmComputed;
  verdict: OmVerdict;
  levers: OmLevers;
  scenarioLabel: string;
}) {
  const confidence =
    verdict.confidence === null
      ? "Not Available"
      : `${Math.round(verdict.confidence > 1 ? verdict.confidence : verdict.confidence * 100)}%`;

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

  const modified =
    levers.pricePct !== 0 || levers.occupancyPts !== 0 || levers.rentPct !== 0 || levers.opexPct !== 0;

  const lists = [
    { title: "Strengths", items: om.strengths },
    { title: "Weaknesses", items: om.weaknesses },
    { title: "Opportunities", items: om.opportunities },
  ];

  return (
    <div className="print-report hidden bg-white p-10 text-neutral-900 print:block">
      <header className="border-b-2 border-neutral-800 pb-4">
        <p className="text-[11px] uppercase tracking-[0.3em] text-neutral-500">Anchora · Investment Analysis</p>
        <h1 className="mt-2 font-display text-3xl">{dealName}</h1>
        <p className="mt-1 text-[12px] text-neutral-600">
          {text(om.text.location)} · Prepared {new Date().toLocaleDateString()} · Scenario: {scenarioLabel}
        </p>
      </header>

      <Section title="Property overview">
        <div className="grid grid-cols-2 gap-x-10">
          <Row label="Property" value={text(om.text.propertyName) === "Not Available" ? dealName : text(om.text.propertyName)} />
          <Row label="Location" value={text(om.text.location)} />
          <Row label="Units" value={computed.units === null ? text(om.text.units) : plain(computed.units)} />
          <Row label="Year built" value={om.text.yearBuilt ?? (om.n.yearBuilt === null ? "Not Available" : plain(om.n.yearBuilt))} />
          <Row label="Occupancy" value={computed.occupancyPct === null ? text(om.text.occupancy) : pct(computed.occupancyPct, 1)} />
          <Row label="Asking price" value={computed.askingPrice === null ? text(om.text.askingPrice) : money(computed.askingPrice)} />
        </div>
      </Section>

      <Section title="Financial summary">
        <div className="grid grid-cols-2 gap-x-10">
          <Row label="Gross revenue" value={money(computed.grossRevenue)} />
          <Row label="Operating expenses" value={money(computed.operatingExpenses)} />
          <Row label="Net operating income" value={computed.noi === null ? text(om.text.noi) : money(computed.noi)} />
          <Row label="Expense ratio" value={pct(computed.expenseRatioPct, 1)} />
          <Row label="Cap rate" value={computed.capRatePct === null ? text(om.text.capRate) : pct(computed.capRatePct, 2)} />
          <Row label="Price per unit" value={computed.pricePerUnit === null ? text(om.text.pricePerUnit) : money(computed.pricePerUnit)} />
          <Row label="Average rent" value={money(computed.averageRent)} />
          <Row
            label="Debt metrics"
            value={computed.hasFinancing ? `DSCR ${computed.dscr?.toFixed(2) ?? "—"}x` : "Not Available — no debt terms provided"}
          />
        </div>
      </Section>

      <Section title="Recommendation">
        <div className="grid grid-cols-3 gap-x-10">
          <Row label="Recommendation" value={text(verdict.recommendation)} />
          <Row label="Risk level" value={text(verdict.riskLevel)} />
          <Row label="AI confidence" value={confidence} />
        </div>
      </Section>

      <Section title="Executive summary">
        <p className="text-[13px] leading-relaxed text-neutral-800">
          {om.text.summary ?? "Not Available — the analysis did not return an executive summary."}
        </p>
      </Section>

      <Section title="Risk flags">
        {om.riskFlags.length ? (
          <ul className="space-y-2">
            {om.riskFlags.map((f, i) => (
              <li key={i} className="break-inside-avoid border-l-2 border-neutral-400 pl-3">
                <p className="text-[13px] font-medium">
                  {f.rule} <span className="uppercase text-[10px] tracking-widest text-neutral-500">{f.severity}</span>
                </p>
                {f.reason ? <p className="text-[12px] text-neutral-600">{f.reason}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-neutral-600">No risk flags were returned by the analysis.</p>
        )}
      </Section>

      {lists.map((l) => (
        <Section key={l.title} title={l.title}>
          {l.items.length ? (
            <ul className="list-disc space-y-1 pl-5 text-[13px] text-neutral-800">
              {l.items.map((i, idx) => (
                <li key={idx}>
                  {i.title}
                  {i.detail ? <span className="text-neutral-600"> — {i.detail}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-neutral-600">None returned by the current analysis.</p>
          )}
        </Section>
      ))}

      {modified ? (
        <Section title="Scenario summary">
          <div className="grid grid-cols-2 gap-x-10">
            <Row label="Purchase price" value={`${levers.pricePct > 0 ? "+" : ""}${levers.pricePct}%`} />
            <Row label="Occupancy" value={`${levers.occupancyPts > 0 ? "+" : ""}${levers.occupancyPts} pts`} />
            <Row label="In-place rent" value={`${levers.rentPct > 0 ? "+" : ""}${levers.rentPct}%`} />
            <Row label="Operating expenses" value={`${levers.opexPct > 0 ? "+" : ""}${levers.opexPct}%`} />
            <Row label="Annual rent growth" value={`${levers.rentGrowthPct}%`} />
            <Row
              label="NOI vs underwritten"
              value={computed.noiChangePct === null ? "Not Available" : `${computed.noiChangePct > 0 ? "+" : ""}${computed.noiChangePct}%`}
            />
          </div>
        </Section>
      ) : null}

      <Section title="Charts">
        <div className="space-y-6">
          {noiSeries.length ? (
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">NOI over the hold</p>
              <AreaChart width={CHART_W} height={CHART_H} data={noiSeries} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ddd" vertical={false} />
                <XAxis dataKey="name" fontSize={10} stroke="#666" />
                <YAxis fontSize={10} stroke="#666" tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Area type="monotone" dataKey="noi" stroke="#2F4F46" fill="#A8C7A1" isAnimationActive={false} />
              </AreaChart>
            </div>
          ) : null}

          {comparison.length ? (
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">
                As underwritten vs scenario
              </p>
              <BarChart width={CHART_W} height={CHART_H} data={comparison} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ddd" vertical={false} />
                <XAxis dataKey="name" fontSize={10} stroke="#666" />
                <YAxis fontSize={10} stroke="#666" tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Bar dataKey="underwritten" fill="#A8C7A1" isAnimationActive={false} />
                <Bar dataKey="scenario" fill="#2F4F46" isAnimationActive={false} />
              </BarChart>
            </div>
          ) : null}

          {revenue.length >= 2 ? (
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">Revenue composition</p>
              <PieChart width={CHART_W} height={CHART_H}>
                <Pie data={revenue} dataKey="value" nameKey="name" outerRadius={80} isAnimationActive={false} label>
                  {revenue.map((_, i) => (
                    <Cell key={i} fill={["#2F4F46", "#C6A86A", "#A8C7A1"][i % 3]} />
                  ))}
                </Pie>
              </PieChart>
            </div>
          ) : null}

          {!noiSeries.length && !comparison.length && revenue.length < 2 ? (
            <p className="text-[13px] text-neutral-600">
              Not enough numeric data was returned to chart this deal.
            </p>
          ) : null}
        </div>
      </Section>

      <footer className="mt-10 border-t border-neutral-300 pt-3 text-[10px] text-neutral-500">
        Generated by Anchora from the uploaded Offering Memorandum. Values shown as "Not Available"
        were not provided by the document and have not been estimated.
      </footer>
    </div>
  );
}
