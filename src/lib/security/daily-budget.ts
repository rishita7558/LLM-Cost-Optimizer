import { getSupabaseAdmin } from "@/lib/database/supabase-admin";

const DEFAULT_DAILY_CAP_USD = 5.0;

interface DailyBudgetState {
  date: string;
  spentUsd: number;
  requests: number;
}

const globalForBudget = globalThis as unknown as {
  __meterlineDailyBudget?: DailyBudgetState;
};

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDailySpendCapUsd(): number {
  const raw = process.env.LLM_DAILY_SPEND_CAP_USD;
  if (!raw) return DEFAULT_DAILY_CAP_USD;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_DAILY_CAP_USD;
  }
  return parsed;
}

function getOrInitMemoryState(): DailyBudgetState {
  const today = getTodayUtc();
  if (
    !globalForBudget.__meterlineDailyBudget ||
    globalForBudget.__meterlineDailyBudget.date !== today
  ) {
    globalForBudget.__meterlineDailyBudget = {
      date: today,
      spentUsd: 0,
      requests: 0,
    };
  }
  return globalForBudget.__meterlineDailyBudget;
}

/**
 * Checks whether the hard daily LLM spend ceiling allows another intake call.
 * Uses Supabase `llm_usage_budget` for durable cross-instance enforcement when configured,
 * falling back to process memory only in local dev without Supabase credentials.
 */
export async function checkAndReserveDailyBudget(
  estimatedMaxCallCostUsd = 0.01
): Promise<{
  allowed: boolean;
  spentUsd: number;
  capUsd: number;
  durable: boolean;
}> {
  const capUsd = getDailySpendCapUsd();
  const today = getTodayUtc();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data, error } = await supabase
      .from("llm_usage_budget")
      .select("estimated_cost_usd")
      .eq("usage_date", today)
      .maybeSingle();

    if (!error) {
      const currentSpent = Number(data?.estimated_cost_usd ?? 0);
      return {
        allowed: currentSpent + estimatedMaxCallCostUsd <= capUsd,
        spentUsd: currentSpent,
        capUsd,
        durable: true,
      };
    }
  }

  const state = getOrInitMemoryState();
  return {
    allowed: state.spentUsd + estimatedMaxCallCostUsd <= capUsd,
    spentUsd: state.spentUsd,
    capUsd,
    durable: false,
  };
}

export async function recordLlmSpend(
  inputTokens: number,
  outputTokens: number,
  inputPer1M = 0.15,
  outputPer1M = 0.6
): Promise<number> {
  const costUsd =
    (inputTokens / 1_000_000) * inputPer1M +
    (outputTokens / 1_000_000) * outputPer1M;

  const today = getTodayUtc();
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data: existing } = await supabase
      .from("llm_usage_budget")
      .select("request_count, input_tokens, output_tokens, estimated_cost_usd")
      .eq("usage_date", today)
      .maybeSingle();

    const nextRequests = Number(existing?.request_count ?? 0) + 1;
    const nextIn = Number(existing?.input_tokens ?? 0) + inputTokens;
    const nextOut = Number(existing?.output_tokens ?? 0) + outputTokens;
    const nextCost = Number(existing?.estimated_cost_usd ?? 0) + costUsd;

    await supabase.from("llm_usage_budget").upsert(
      {
        usage_date: today,
        request_count: nextRequests,
        input_tokens: nextIn,
        output_tokens: nextOut,
        estimated_cost_usd: Number(nextCost.toFixed(6)),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "usage_date" }
    );
  }

  const state = getOrInitMemoryState();
  state.spentUsd += costUsd;
  state.requests += 1;
  return costUsd;
}

export function resetDailyBudgetForTests(initialSpentUsd = 0): void {
  globalForBudget.__meterlineDailyBudget = {
    date: getTodayUtc(),
    spentUsd: initialSpentUsd,
    requests: 0,
  };
}
