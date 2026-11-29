import type { SupabaseClient } from "@supabase/supabase-js";
import { ANALYST_MODEL, requireGatewayKey } from "./ai-gateway.server";
import {
  assessRisk,
  computeMetrics,
  dataCompleteness,
  generateScenarios,
  normalizeAdjustments,
  normalizeFinancials,
  type Financials,
  type InvestorProfile,
} from "./risk-engine";

type Db = SupabaseClient<any, any, any>;

export type IncomingDocument = {
  name: string;
  docType: string;
  mimeType: string;
  size: number;
  text?: string;
  dataUrl?: string;
};

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

async function callGateway(body: Record<string, unknown>) {
  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": requireGatewayKey(),
    },
    body: JSON.stringify(body),
  });

  if (res.status === 429) throw new Error("The AI analyst is rate limited right now. Try again in a moment.");
  if (res.status === 402) throw new Error("AI credits are exhausted. Add credits to continue analysis.");
  if (!res.ok) throw new Error(`AI request failed (${res.status}): ${await res.text()}`);

  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return json.choices?.[0]?.message?.content ?? "";
}

function parseJson<T>(raw: string, fallback: T): T {
  const cleaned = raw.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) return fallback;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T;
  } catch {
    return fallback;
  }
}

const EXTRACTION_INSTRUCTIONS = `You are a senior multifamily acquisitions analyst reading deal documents.
Extract every figure you can support from the documents. Never invent precise numbers you cannot infer;
when you must estimate from context, do it conservatively and say so in dataNotes.

Return ONLY JSON with this exact shape:
{
  "dealName": string,
  "property": {
    "address": string, "city": string, "state": string, "propertyType": string,
    "units": number, "yearBuilt": number, "squareFeet": number, "highlights": string[]
  },
  "financials": {
    "purchasePrice": number, "units": number, "occupancyPct": number, "avgMonthlyRent": number,
    "otherIncomeAnnual": number, "operatingExpensesAnnual": number, "loanToValuePct": number,
    "interestRatePct": number, "amortizationYears": number, "marketCapRatePct": number,
    "marketRentPerUnit": number, "yearBuilt": number
  },
  "summary": string,
  "strengths": [{"title": string, "detail": string}],
  "weaknesses": [{"title": string, "detail": string}],
  "opportunities": [{"title": string, "detail": string}],
  "dataNotes": string[]
}
Money values are annual USD numbers with no formatting. Percentages are numbers like 93.5, not 0.935.
If leverage terms are absent, use 65 LTV, 6.5% interest, 30-year amortization and note the assumption.`;

export async function extractDealFromDocuments(documents: IncomingDocument[]) {
  const content: Record<string, unknown>[] = [
    {
      type: "text",
      text: `Analyze these ${documents.length} document(s) for a multifamily acquisition.`,
    },
  ];

  for (const doc of documents) {
    content.push({ type: "text", text: `--- Document: ${doc.name} (${doc.docType}) ---` });
    if (doc.dataUrl) {
      content.push({
        type: "file",
        file: { filename: doc.name, file_data: doc.dataUrl },
      });
    } else if (doc.text) {
      content.push({ type: "text", text: doc.text.slice(0, 60000) });
    }
  }

  const raw = await callGateway({
    model: ANALYST_MODEL,
    messages: [
      { role: "system", content: EXTRACTION_INSTRUCTIONS },
      { role: "user", content },
    ],
    response_format: { type: "json_object" },
  });

  return parseJson<Record<string, any>>(raw, {});
}

export function buildDealState(
  extraction: Record<string, any>,
  profile: InvestorProfile,
  overrides?: Partial<Financials>,
) {
  const financials = normalizeFinancials({
    ...(extraction.financials ?? {}),
    units: extraction.financials?.units || extraction.property?.units || 0,
    ...(overrides ?? {}),
  });
  const metrics = computeMetrics(financials, normalizeAdjustments(null));
  const scenarios = generateScenarios(financials, metrics);
  const risk = assessRisk(metrics, profile, { dataCompleteness: dataCompleteness(financials) });

  return { financials, metrics, scenarios, risk };
}

export async function narrateRecommendation(args: {
  dealName: string;
  property: Record<string, any>;
  profile: InvestorProfile;
  metrics: Record<string, number>;
  risk: Record<string, any>;
  extraction: Record<string, any>;
  scenarioTitle?: string;
}) {
  const raw = await callGateway({
    model: ANALYST_MODEL,
    messages: [
      {
        role: "system",
        content: `You are a trusted multifamily investment analyst talking with a client.
Write in warm, plain, confident language — no jargon dumps, no bullet-point salad, no hedging clichés.
Return ONLY JSON: {"reasoning": string, "watchItems": string[], "nextSteps": string[]}
"reasoning" is 3-5 conversational sentences explaining WHY the recommendation lands where it does for THIS investor,
referencing the specific numbers. watchItems and nextSteps are 2-4 short items each.`,
      },
      {
        role: "user",
        content: JSON.stringify(args),
      },
    ],
    response_format: { type: "json_object" },
  });

  return parseJson<{ reasoning: string; watchItems: string[]; nextSteps: string[] }>(raw, {
    reasoning: "",
    watchItems: [],
    nextSteps: [],
  });
}

export async function loadDealContext(supabase: Db, dealId: string) {
  const [{ data: deal }, { data: docs }, { data: profile }] = await Promise.all([
    supabase.from("deals").select("*").eq("id", dealId).maybeSingle(),
    supabase.from("deal_documents").select("name, doc_type, content").eq("deal_id", dealId),
    supabase.from("investor_profiles").select("*").maybeSingle(),
  ]);
  return { deal, docs: docs ?? [], profile };
}

export function buildChatSystemPrompt(ctx: {
  deal: any;
  docs: { name: string; doc_type: string; content: string | null }[];
  profile: any;
  scenarioLabel?: string;
  metrics?: Record<string, number>;
}) {
  const docDigest = ctx.docs
    .map((d) => `### ${d.name} (${d.doc_type})\n${(d.content ?? "").slice(0, 12000)}`)
    .join("\n\n");

  return `You are Anchora, a senior multifamily investment analyst working alongside your client inside their deal workspace.
You are curious, direct, and numerate. You think out loud in plain English, quantify claims, and flag uncertainty honestly.
Never invent document facts — if something is not in the documents or the extracted model, say what is missing and what you'd assume.

INVESTOR MANDATE: ${JSON.stringify(ctx.profile ?? {})}
DEAL: ${ctx.deal?.name ?? "Untitled"}
PROPERTY: ${JSON.stringify(ctx.deal?.property ?? {})}
UNDERWRITING INPUTS: ${JSON.stringify(ctx.deal?.financials ?? {})}
CURRENT SCENARIO: ${ctx.scenarioLabel ?? "As presented"}
CURRENT METRICS: ${JSON.stringify(ctx.metrics ?? {})}
PRIOR ANALYSIS: ${JSON.stringify(ctx.deal?.analysis ?? {})}

DOCUMENT EXCERPTS:
${docDigest || "(no document text captured)"}

Answer in short markdown. Lead with the answer, then the reasoning. Offer one useful next question when it helps the client explore.`;
}
