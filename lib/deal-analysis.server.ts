import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildDealState,
  extractDealFromDocuments,
  narrateRecommendation,
  type IncomingDocument,
} from "./deals.server";
import {
  assessRisk,
  computeMetrics,
  dataCompleteness,
  normalizeAdjustments,
  normalizeFinancials,
  type Adjustments,
  type InvestorProfile,
} from "./risk-engine";

type Db = SupabaseClient<any, any, any>;

const DEFAULT_PROFILE: InvestorProfile = {
  strategy: "core_plus",
  risk_tolerance: "moderate",
  objective: "balanced",
  horizon_years: 5,
};

export async function runDocumentAnalysis(
  supabase: Db,
  userId: string,
  dealId: string,
  documents: IncomingDocument[],
) {
  const { data: profileRow } = await supabase.from("investor_profiles").select("*").maybeSingle();
  const profile = { ...DEFAULT_PROFILE, ...(profileRow ?? {}) } as InvestorProfile;

  const extraction = await extractDealFromDocuments(documents);
  const state = buildDealState(extraction, profile);

  const narrative = await narrateRecommendation({
    dealName: extraction.dealName ?? "Untitled deal",
    property: extraction.property ?? {},
    profile,
    metrics: state.metrics as unknown as Record<string, number>,
    risk: state.risk as unknown as Record<string, any>,
    extraction: {
      summary: extraction.summary,
      strengths: extraction.strengths,
      weaknesses: extraction.weaknesses,
      opportunities: extraction.opportunities,
    },
  });

  if (documents.length) {
    await supabase.from("deal_documents").insert(
      documents.map((d) => ({
        deal_id: dealId,
        user_id: userId,
        name: d.name,
        doc_type: d.docType,
        mime_type: d.mimeType,
        size_bytes: d.size,
        content: d.text?.slice(0, 200000) ?? null,
      })),
    );
  }

  const analysis = {
    summary: extraction.summary ?? "",
    strengths: extraction.strengths ?? [],
    weaknesses: extraction.weaknesses ?? [],
    opportunities: extraction.opportunities ?? [],
    dataNotes: extraction.dataNotes ?? [],
    reasoning: narrative.reasoning,
    watchItems: narrative.watchItems,
    nextSteps: narrative.nextSteps,
    generatedAt: new Date().toISOString(),
  };

  const { data: deal, error } = await supabase
    .from("deals")
    .update({
      name: extraction.dealName || undefined,
      status: "analyzed",
      property: extraction.property ?? {},
      financials: state.financials as unknown as Record<string, number>,
      scenarios: state.scenarios as unknown as Record<string, unknown>[],
      analysis,
      selected_scenario_id: "base",
      adjustments: normalizeAdjustments(null) as unknown as Record<string, number>,
    })
    .eq("id", dealId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return deal;
}

export async function runScenarioExplanation(
  supabase: Db,
  input: { dealId: string; scenarioTitle: string; adjustments: Adjustments },
) {
  const [{ data: deal }, { data: profileRow }] = await Promise.all([
    supabase.from("deals").select("*").eq("id", input.dealId).maybeSingle(),
    supabase.from("investor_profiles").select("*").maybeSingle(),
  ]);
  if (!deal) throw new Error("Deal not found");

  const profile = { ...DEFAULT_PROFILE, ...(profileRow ?? {}) } as InvestorProfile;
  const financials = normalizeFinancials(deal.financials as any);
  const adjustments = normalizeAdjustments(input.adjustments);
  const metrics = computeMetrics(financials, adjustments);
  const risk = assessRisk(metrics, profile, { dataCompleteness: dataCompleteness(financials) });

  const narrative = await narrateRecommendation({
    dealName: deal.name,
    property: (deal.property ?? {}) as Record<string, any>,
    profile,
    metrics: metrics as unknown as Record<string, number>,
    risk: risk as unknown as Record<string, any>,
    extraction: (deal.analysis ?? {}) as Record<string, any>,
    scenarioTitle: input.scenarioTitle,
  });

  return { narrative, metrics, risk };
}

export async function saveWebhookAnalysis(
  supabase: Db,
  userId: string,
  dealId: string,
  payload: unknown,
  documents: { name: string; docType: string; mimeType: string; size: number; text?: string }[],
) {
  const { mapWebhookOutput } = await import("./webhook-mapping");
  const { mapOm } = await import("./om-model");
  const { data: profileRow } = await supabase.from("investor_profiles").select("*").maybeSingle();
  const profile = { ...DEFAULT_PROFILE, ...(profileRow ?? {}) } as InvestorProfile;

  const mapped = mapWebhookOutput(payload);
  const om = mapOm(payload);

  const financials = normalizeFinancials(mapped.financials);
  const adjustments = normalizeAdjustments(null);
  const metrics = computeMetrics(financials, adjustments);
  const { generateScenarios } = await import("./risk-engine");
  const scenarios = generateScenarios(financials, metrics);
  const risk = assessRisk(metrics, profile, { dataCompleteness: dataCompleteness(financials) });

  if (documents.length) {
    await supabase.from("deal_documents").insert(
      documents.map((d) => ({
        deal_id: dealId,
        user_id: userId,
        name: d.name,
        doc_type: d.docType,
        mime_type: d.mimeType,
        size_bytes: d.size,
        content: d.text?.slice(0, 200000) ?? null,
      })),
    );
  }

  const analysis = {
    ...mapped.analysis,
    om,
    reported: mapped.reported,
    riskLevel: mapped.reported.riskLevel ?? mapped.analysis.riskLevel,

    recommendation: mapped.reported.recommendation ?? mapped.analysis.recommendation,
    summary: mapped.reported.summary ?? mapped.analysis.summary,
    reasoning: mapped.analysis.recommendationReason || mapped.reported.summary || "",
    engineRecommendation: risk.recommendation,
    engineScore: risk.score,
    source: "n8n-webhook",
    generatedAt: new Date().toISOString(),
  };

  const { data: deal, error } = await supabase
    .from("deals")
    .update({
      name: mapped.dealName || undefined,
      status: "analyzed",
      property: mapped.property,
      financials: financials as unknown as Record<string, number>,
      scenarios: scenarios as unknown as Record<string, unknown>[],
      analysis,
      selected_scenario_id: "base",
      adjustments: adjustments as unknown as Record<string, number>,
    })
    .eq("id", dealId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return deal;
}
