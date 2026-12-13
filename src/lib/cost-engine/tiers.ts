import { calculateModelMonthlyCost } from "@/lib/cost-engine/pricing";
import type { ModelComparisonOption } from "@/lib/cost-engine/types";
import { getProviderName, MODEL_CATALOG } from "@/lib/models/catalog";
import type {
  ModelOption,
  ModelTier,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/types/workload";

const TIER_RANK: Record<ModelTier, number> = {
  flagship: 3,
  "mid-tier": 2,
  smallest: 1,
};

/**
 * Minimum allowed model tier based on task type and quality requirement
 * (mirrors MODEL_TIERS.md).
 */
export function getMinimumAllowedTier(
  taskType: TaskType,
  qualityRequirement: QualityRequirement
): ModelTier {
  if (qualityRequirement === "must_stay_frontier") {
    return "flagship";
  }

  if (qualityRequirement === "good_enough") {
    return "mid-tier";
  }

  // cheapest_that_works: smallest is eligible across all task types,
  // with documented accuracy trade-offs for complex tasks.
  if (taskType === "agentic" || taskType === "code_generation") {
    return "smallest";
  }
  return "smallest";
}

export function isModelEligibleForWorkload(
  candidate: ModelOption,
  workload: WorkloadLine
): boolean {
  const minTier = getMinimumAllowedTier(
    workload.taskType,
    workload.qualityRequirement
  );
  if (TIER_RANK[candidate.tier] < TIER_RANK[minTier]) {
    return false;
  }

  const requiredContext = workload.avgInputTokens + workload.avgOutputTokens;
  if (
    candidate.contextWindow !== null &&
    requiredContext > candidate.contextWindow
  ) {
    return false;
  }

  return true;
}

export function describeSuitabilityAndTradeOff(
  candidate: ModelOption,
  current: ModelOption,
  workload: WorkloadLine
): { suitability: string; tradeOff: string; supportingEvidence: string } {
  const sameModel = candidate.id === current.id;
  const sameTier = candidate.tier === current.tier;

  let suitability = "High fit for task and quality bar";
  if (workload.taskType === "classification" && candidate.tier === "smallest") {
    suitability = "Ideal for high-volume classification and extraction";
  } else if (
    (workload.taskType === "code_generation" || workload.taskType === "agentic") &&
    candidate.tier === "smallest"
  ) {
    suitability = "Budget fit; test on multi-step edge cases";
  } else if (candidate.tier === "flagship") {
    suitability = "Frontier-grade reasoning and reliability";
  }

  let tradeOff: string;
  if (sameModel) {
    tradeOff = "No model change; retains current behavior and prompt tuning.";
  } else if (sameTier) {
    tradeOff = `Same ${candidate.tier} tier on ${getProviderName(candidate.provider)}; requires prompt/API adapter validation.`;
  } else if (candidate.tier === "mid-tier") {
    tradeOff =
      "Moves from flagship to mid-tier; strong general quality with minor loss on complex edge-case reasoning.";
  } else {
    tradeOff =
      "Moves to smallest tier; maximum cost reduction, best paired with structured prompts or fallback evals.";
  }

  const supportingEvidence = `Tier: ${candidate.tier} (${MODEL_TIERS_REF[candidate.provider]}); verified ${candidate.lastVerified} at ${candidate.pricingUrl}`;

  return { suitability, tradeOff, supportingEvidence };
}

const MODEL_TIERS_REF: Record<ModelOption["provider"], string> = {
  openai: "OpenAI Models",
  anthropic: "Anthropic Models",
  google: "Gemini Models",
  mistral: "Mistral Models",
  deepseek: "DeepSeek Models",
  groq: "Groq Supported Models",
};

export function getRankedAlternatives(
  workload: WorkloadLine,
  currentModel: ModelOption,
  currentMonthlyCostUsd: number,
  limit = 3
): ModelComparisonOption[] {
  const eligible = MODEL_CATALOG.filter((candidate) =>
    isModelEligibleForWorkload(candidate, workload)
  );

  const scored = eligible
    .map((candidate) => {
      const { totalCostUsd } = calculateModelMonthlyCost(
        workload.monthlyRequests,
        workload.avgInputTokens,
        workload.avgOutputTokens,
        candidate
      );
      const meta = describeSuitabilityAndTradeOff(
        candidate,
        currentModel,
        workload
      );

      return {
        modelId: candidate.id,
        modelName: candidate.name,
        provider: candidate.provider,
        providerName: getProviderName(candidate.provider),
        tier: candidate.tier,
        estimatedMonthlyCostUsd: totalCostUsd,
        monthlySavingsVsCurrentUsd: Math.max(
          0,
          currentMonthlyCostUsd - totalCostUsd
        ),
        suitability: meta.suitability,
        tradeOff: meta.tradeOff,
        supportingEvidence: meta.supportingEvidence,
      };
    })
    .sort((a, b) => a.estimatedMonthlyCostUsd - b.estimatedMonthlyCostUsd);

  return scored.slice(0, limit);
}

export function getCheapestSmallModel(
  workload: WorkloadLine
): ModelOption | undefined {
  const requiredContext = workload.avgInputTokens + workload.avgOutputTokens;
  const smallModels = MODEL_CATALOG.filter(
    (m) =>
      m.tier === "smallest" &&
      (m.contextWindow === null || requiredContext <= m.contextWindow)
  );

  if (smallModels.length === 0) return undefined;

  return [...smallModels].sort((a, b) => {
    const costA = calculateModelMonthlyCost(
      1000,
      workload.avgInputTokens,
      workload.avgOutputTokens,
      a
    ).totalCostUsd;
    const costB = calculateModelMonthlyCost(
      1000,
      workload.avgInputTokens,
      workload.avgOutputTokens,
      b
    ).totalCostUsd;
    return costA - costB;
  })[0];
}
