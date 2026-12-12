import type { WorkloadLine } from "@/types/workload";

export interface ReportRecord {
  id: string;
  public_slug: string;
  workloads_json: WorkloadLine[];
  summary_json: Record<string, unknown>;
  pricing_version: string;
  created_at: string;
}

export interface LeadRecord {
  id: string;
  report_id: string | null;
  email: string;
  company_name: string | null;
  role: string | null;
  monthly_spend_band: string | null;
  qualified_for_call: boolean;
  created_at: string;
}

export interface PriceAlertSubscriptionRecord {
  id: string;
  email: string;
  stack_json: Array<{ provider: string; modelId: string }>;
  is_active: boolean;
  created_at: string;
}

export interface LlmUsageBudgetRecord {
  usage_date: string;
  request_count: number;
  input_tokens: number;
  output_tokens: number;
  estimated_cost_usd: number;
  updated_at: string;
}
