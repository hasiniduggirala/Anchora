import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { IncomingDocument } from "./deals.server";
import type { Adjustments, Financials } from "./risk-engine";

export const getWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: profile }, { data: deals }] = await Promise.all([
      context.supabase.from("investor_profiles").select("*").maybeSingle(),
      context.supabase.from("deals").select("*").order("updated_at", { ascending: false }),
    ]);
    return { profile, deals: deals ?? [] };
  });

export const saveInvestorProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: Record<string, unknown>) => input)
  .handler(async ({ data, context }) => {
    const { error, data: saved } = await context.supabase
      .from("investor_profiles")
      .upsert(
        { ...data, user_id: context.userId, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      )
      .select()
      .single();
    if (error) throw new Error(error.message);
    return saved;
  });

export const createDeal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { name: string }) => input)
  .handler(async ({ data, context }) => {
    const { data: deal, error } = await context.supabase
      .from("deals")
      .insert({ user_id: context.userId, name: data.name || "Untitled deal" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return deal;
  });

export const deleteDeal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { dealId: string }) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("deals").delete().eq("id", data.dealId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getDeal = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { dealId: string }) => input)
  .handler(async ({ data, context }) => {
    const [{ data: deal, error }, { data: documents }, { data: messages }, { data: profile }] =
      await Promise.all([
        context.supabase.from("deals").select("*").eq("id", data.dealId).maybeSingle(),
        context.supabase
          .from("deal_documents")
          .select("id, name, doc_type, mime_type, size_bytes, created_at")
          .eq("deal_id", data.dealId)
          .order("created_at"),
        context.supabase
          .from("deal_messages")
          .select("id, role, content, created_at")
          .eq("deal_id", data.dealId)
          .order("created_at"),
        context.supabase.from("investor_profiles").select("*").maybeSingle(),
      ]);
    if (error) throw new Error(error.message);
    return { deal, documents: documents ?? [], messages: messages ?? [], profile };
  });

export const updateDealState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      dealId: string;
      adjustments?: Adjustments;
      selectedScenarioId?: string | null;
      financials?: Partial<Financials>;
      name?: string;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const patch: Record<string, any> = {};
    if (data.adjustments) patch.adjustments = data.adjustments;
    if (data.selectedScenarioId !== undefined) patch.selected_scenario_id = data.selectedScenarioId;
    if (data.financials) patch.financials = data.financials;
    if (data.name) patch.name = data.name;

    const { data: deal, error } = await context.supabase
      .from("deals")
      .update(patch as never)
      .eq("id", data.dealId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return deal;
  });

export const analyzeDocuments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { dealId: string; documents: IncomingDocument[] }) => input)
  .handler(async ({ data, context }) => {
    const { runDocumentAnalysis } = await import("./deal-analysis.server");
    return runDocumentAnalysis(context.supabase, context.userId, data.dealId, data.documents);
  });

export const explainScenario = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { dealId: string; scenarioTitle: string; adjustments: Adjustments }) => input,
  )
  .handler(async ({ data, context }) => {
    const { runScenarioExplanation } = await import("./deal-analysis.server");
    return runScenarioExplanation(context.supabase, data);
  });

export const appendMessages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { dealId: string; messages: { role: string; content: string }[] }) => input)
  .handler(async ({ data, context }) => {
    if (!data.messages.length) return { ok: true };
    const { error } = await context.supabase.from("deal_messages").insert(
      data.messages.map((m) => ({
        deal_id: data.dealId,
        user_id: context.userId,
        role: m.role,
        content: m.content,
      })),
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveWebhookAnalysis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      dealId: string;
      output: unknown;
      documents: { name: string; docType: string; mimeType: string; size: number; text?: string }[];
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const { saveWebhookAnalysis: run } = await import("./deal-analysis.server");
    return run(context.supabase, context.userId, data.dealId, data.output, data.documents);
  });
