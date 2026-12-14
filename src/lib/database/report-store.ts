import crypto from "node:crypto";
import type { PortfolioCostSummary } from "@/lib/cost-engine";
import { getSupabaseAdmin } from "@/lib/database/supabase-admin";
import type { WorkloadLine } from "@/types/workload";

export interface PublicReportData {
  publicSlug: string;
  workloads: WorkloadLine[];
  summary: PortfolioCostSummary;
  pricingVersion: string;
  createdAt: string;
}

export interface LeadSubmissionPayload {
  email: string;
  companyName?: string;
  role?: string;
  monthlySpendBand?: string;
  qualifiedForCall: boolean;
}

// Local dev fallback store when Supabase env vars are not configured
const globalForStore = globalThis as unknown as {
  __meterlineReports?: Map<string, PublicReportData>;
  __meterlineLeads?: Array<LeadSubmissionPayload & { reportSlug: string }>;
  __meterlineAlerts?: Map<string, { email: string; stack: Array<{ provider: string; modelId: string }> }>;
};

const memoryReports =
  globalForStore.__meterlineReports ?? new Map<string, PublicReportData>();
const memoryLeads = globalForStore.__meterlineLeads ?? [];
const memoryAlerts =
  globalForStore.__meterlineAlerts ??
  new Map<string, { email: string; stack: Array<{ provider: string; modelId: string }> }>();

if (!globalForStore.__meterlineReports) {
  globalForStore.__meterlineReports = memoryReports;
  globalForStore.__meterlineLeads = memoryLeads;
  globalForStore.__meterlineAlerts = memoryAlerts;
}

export function generatePublicSlug(): string {
  return crypto.randomBytes(6).toString("base64url");
}

export async function saveReportAndLead(
  workloads: WorkloadLine[],
  summary: PortfolioCostSummary,
  lead: LeadSubmissionPayload
): Promise<{ publicSlug: string; storageMode: "supabase" | "memory" }> {
  const publicSlug = generatePublicSlug();
  const createdAt = new Date().toISOString();
  const pricingVersion = "2026-12-13";

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data: reportRow, error: reportError } = await supabase
      .from("reports")
      .insert({
        public_slug: publicSlug,
        workloads_json: workloads,
        summary_json: summary,
        pricing_version: pricingVersion,
      })
      .select("id, public_slug")
      .single();

    if (reportError || !reportRow) {
      throw new Error(
        `Failed to persist report in Supabase: ${reportError?.message ?? "unknown error"}`
      );
    }

    const { error: leadError } = await supabase.from("leads").insert({
      report_id: reportRow.id,
      email: lead.email.toLowerCase(),
      company_name: lead.companyName ?? null,
      role: lead.role ?? null,
      monthly_spend_band: lead.monthlySpendBand ?? null,
      qualified_for_call: lead.qualifiedForCall,
    });

    if (leadError) {
      throw new Error(
        `Report saved, but failed to store lead record: ${leadError.message}`
      );
    }

    return { publicSlug: reportRow.public_slug, storageMode: "supabase" };
  }

  // Fallback for local testing without Supabase credentials
  memoryReports.set(publicSlug, {
    publicSlug,
    workloads,
    summary,
    pricingVersion,
    createdAt,
  });
  memoryLeads.push({
    ...lead,
    email: lead.email.toLowerCase(),
    reportSlug: publicSlug,
  });

  return { publicSlug, storageMode: "memory" };
}

/**
 * Fetches a sanitized public report by slug.
 * Never returns email, company name, or lead metadata.
 */
export async function getPublicReportBySlug(
  slug: string
): Promise<PublicReportData | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("reports")
      .select("public_slug, workloads_json, summary_json, pricing_version, created_at")
      .eq("public_slug", slug)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return {
      publicSlug: data.public_slug as string,
      workloads: data.workloads_json as WorkloadLine[],
      summary: data.summary_json as PortfolioCostSummary,
      pricingVersion: data.pricing_version as string,
      createdAt: data.created_at as string,
    };
  }

  return memoryReports.get(slug) ?? null;
}

export async function savePriceAlertSubscription(
  email: string,
  stack: Array<{ provider: string; modelId: string }>
): Promise<{ alreadySubscribed: boolean; storageMode: "supabase" | "memory" }> {
  const normalizedEmail = email.toLowerCase();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data: existing } = await supabase
      .from("price_alert_subscriptions")
      .select("id")
      .eq("is_active", true)
      .ilike("email", normalizedEmail)
      .maybeSingle();

    if (existing) {
      return { alreadySubscribed: true, storageMode: "supabase" };
    }

    const { error } = await supabase.from("price_alert_subscriptions").insert({
      email: normalizedEmail,
      stack_json: stack,
      is_active: true,
    });

    if (error) {
      throw new Error(`Failed to save price alert: ${error.message}`);
    }

    return { alreadySubscribed: false, storageMode: "supabase" };
  }

  if (memoryAlerts.has(normalizedEmail)) {
    return { alreadySubscribed: true, storageMode: "memory" };
  }

  memoryAlerts.set(normalizedEmail, { email: normalizedEmail, stack });
  return { alreadySubscribed: false, storageMode: "memory" };
}
