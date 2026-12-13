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

function getOrInitState(): DailyBudgetState {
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
 * Reserves a conservative worst-case per-call estimate ($0.01) before calling the LLM.
 */
export function checkAndReserveDailyBudget(
  estimatedMaxCallCostUsd = 0.01
): { allowed: boolean; spentUsd: number; capUsd: number } {
  const capUsd = getDailySpendCapUsd();
  const state = getOrInitState();

  if (state.spentUsd + estimatedMaxCallCostUsd > capUsd) {
    return {
      allowed: false,
      spentUsd: state.spentUsd,
      capUsd,
    };
  }

  return {
    allowed: true,
    spentUsd: state.spentUsd,
    capUsd,
  };
}

export function recordLlmSpend(
  inputTokens: number,
  outputTokens: number,
  inputPer1M = 0.15,
  outputPer1M = 0.6
): number {
  const state = getOrInitState();
  const costUsd =
    (inputTokens / 1_000_000) * inputPer1M +
    (outputTokens / 1_000_000) * outputPer1M;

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
