import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PropertyOverview } from "./PropertyOverview";
import { OmMetricGrid } from "./OmMetricGrid";
import { OmReport } from "./OmReport";
import { OmWhatIf } from "./OmWhatIf";
import { OmCharts } from "./OmCharts";
import { OmCompare, type SavedOmScenario } from "./OmCompare";
import { OmChat } from "./OmChat";
import { DealChat } from "./DealChat";
import { DocumentIntake, type StagedDoc } from "./DocumentIntake";
import {
  baselineLevers,
  computeOm,
  deriveVerdict,
  type Om,
  type OmLevers,
} from "@/lib/om-model";
import type { Metrics } from "@/lib/risk-engine";

export function OmWorkspace({
  dealId,
  om,
  levers,
  documents,
  messages,
  metrics,
  saved,
  analyzing,
  askOmTurns,
  onAskOmTurns,
  analystMessages,
  onAnalystMessages,
  onLevers,
  onReset,
  onSaveScenario,
  onRemoveScenario,
  onApplyScenario,
  onPersistMessages,
  onAnalyze,
}: {
  dealId: string;
  om: Om;
  levers: OmLevers;
  documents: any[];
  messages: any[];
  metrics: Metrics;
  saved: SavedOmScenario[];
  analyzing: boolean;
  askOmTurns: { id: string; role: string; content: string }[];
  onAskOmTurns: (
    updater: (prev: { id: string; role: string; content: string }[]) => {
      id: string;
      role: string;
      content: string;
    }[],
  ) => void;
  analystMessages: { id: string; role: string; content: string }[];
  onAnalystMessages: (msgs: { id: string; role: string; content: string }[]) => void;
  onLevers: (l: OmLevers) => void;
  onReset: () => void;
  onSaveScenario: () => void;
  onRemoveScenario: (id: string) => void;
  onApplyScenario: (s: SavedOmScenario) => void;
  onPersistMessages: (msgs: { role: string; content: string }[]) => void;
  onAnalyze: (docs: StagedDoc[]) => void;

}) {
  const baseline = useMemo(() => computeOm(om, baselineLevers(om)), [om]);
  const computed = useMemo(() => computeOm(om, levers), [om, levers]);
  const verdict = useMemo(() => deriveVerdict(om, computed, levers), [om, computed, levers]);

  const modified =
    levers.pricePct !== 0 || levers.occupancyPts !== 0 || levers.rentPct !== 0 || levers.opexPct !== 0;
  const scenarioLabel = modified ? "Your scenario" : "As underwritten";

  const omText =
    om.omText ??
    (documents.map((d: any) => d?.content).filter(Boolean).join("\n\n") ||
      JSON.stringify(om.raw));

  return (
    <div className="mt-10 space-y-14">
      <section>
        <p className="eyebrow">Property overview</p>
        <h2 className="mt-3 text-3xl">The asset at a glance</h2>
        <div className="mt-7">
          <PropertyOverview
            property={{}}
            metrics={metrics}
            reported={{
              propertyName: om.text.propertyName,
              location: om.text.location,
              units: om.text.units,
              yearBuilt: om.text.yearBuilt,
              occupancy: om.text.occupancy,
              askingPrice: om.text.askingPrice,
              pricePerUnit: om.text.pricePerUnit,
              noi: om.text.noi,
              capRate: om.text.capRate,
              riskLevel: om.text.riskLevel,
              recommendation: om.text.recommendation,
              summary: om.text.summary,
            }}
          />
        </div>
      </section>

      <section>
        <p className="eyebrow">Financial metrics</p>
        <h2 className="mt-3 text-3xl">Underwriting, live</h2>
        <div className="mt-7">
          <OmMetricGrid om={om} computed={computed} baseline={baseline} verdict={verdict} />
        </div>
      </section>

      <Tabs defaultValue="brief">
        <TabsList className="no-print">
          <TabsTrigger value="brief">Recommendation &amp; risk</TabsTrigger>
          <TabsTrigger value="whatif">What-if studio</TabsTrigger>
          <TabsTrigger value="compare">Compare</TabsTrigger>
          <TabsTrigger value="askom">Ask the OM</TabsTrigger>
          <TabsTrigger value="chat">AI Analyst</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        <TabsContent value="brief" className="mt-6">
          <OmReport om={om} computed={computed} verdict={verdict} scenarioLabel={scenarioLabel} />
        </TabsContent>

        <TabsContent value="whatif" className="mt-6 space-y-6">
          <OmWhatIf
            om={om}
            levers={levers}
            computed={computed}
            baseline={baseline}
            verdict={verdict}
            onChange={onLevers}
            onReset={onReset}
            onSaveScenario={onSaveScenario}
          />
          <OmCharts om={om} computed={computed} baseline={baseline} />
        </TabsContent>

        <TabsContent value="compare" className="mt-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl">Scenario comparison</h2>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                Save the assumptions you care about and read gross revenue, expenses and NOI side by
                side.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={onSaveScenario}>
              Save current assumptions
            </Button>
          </div>
          <OmCompare om={om} saved={saved} onRemove={onRemoveScenario} onApply={onApplyScenario} />
        </TabsContent>

        <TabsContent value="askom" className="mt-6">
          <OmChat
            dealId={dealId}
            omText={omText}
            turns={askOmTurns}
            onTurns={onAskOmTurns}
            onPersist={onPersistMessages}
          />
        </TabsContent>

        <TabsContent value="chat" className="mt-6">
          <DealChat
            dealId={dealId}
            initialMessages={analystMessages as any}
            scenarioLabel={scenarioLabel}
            metrics={metrics}
            onPersist={onPersistMessages}
            onHistoryChange={onAnalystMessages}
          />
        </TabsContent>


        <TabsContent value="documents" className="mt-6 max-w-2xl">
          <DocumentIntake existing={documents} analyzing={analyzing} onAnalyze={onAnalyze} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
