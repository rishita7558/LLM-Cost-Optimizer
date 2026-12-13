import type { ModelOption, ProviderId } from "@/types/workload";

const TOKENS_PER_MILLION = 1_000_000;

/**
 * Minimum repeated prefix tokens required for prompt caching by provider.
 * Providers without prompt caching support return null.
 */
export const PROVIDER_MIN_CACHE_TOKENS: Record<ProviderId, number | null> = {
  openai: 1024,
  anthropic: 1024,
  google: 1024,
  mistral: 1024,
  deepseek: 64,
  groq: null,
};

export const PROVIDER_CACHE_TTL_NOTE: Record<ProviderId, string> = {
  openai: "Automatic prefix caching (5–10 min inactivity TTL)",
  anthropic: "Explicit ephemeral cache (5-min TTL; 1.25x write, 0.05x read)",
  google: "Context caching (up to 90% read discount)",
  mistral: "Prefix caching on Mistral Large 4 only",
  deepseek: "Automatic context caching (64-token block size)",
  groq: "Prompt caching not supported",
};

export function tokensToCostUsd(tokens: number, pricePer1M: number): number {
  if (tokens <= 0 || pricePer1M <= 0) return 0;
  return (tokens / TOKENS_PER_MILLION) * pricePer1M;
}

export function calculateModelMonthlyCost(
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  model: ModelOption
): { inputCostUsd: number; outputCostUsd: number; totalCostUsd: number } {
  const totalInputTokens = monthlyRequests * avgInputTokens;
  const totalOutputTokens = monthlyRequests * avgOutputTokens;

  const inputCostUsd = tokensToCostUsd(
    totalInputTokens,
    model.pricing.inputPer1M
  );
  const outputCostUsd = tokensToCostUsd(
    totalOutputTokens,
    model.pricing.outputPer1M
  );

  return {
    inputCostUsd,
    outputCostUsd,
    totalCostUsd: inputCostUsd + outputCostUsd,
  };
}
