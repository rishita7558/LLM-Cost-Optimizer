import {
  calculateModelMonthlyCost,
  PROVIDER_CACHE_TTL_NOTE,
  PROVIDER_MIN_CACHE_TOKENS,
  tokensToCostUsd,
} from "@/lib/cost-engine/pricing";
import {
  getCheapestSmallModel,
  getRankedAlternatives,
  isModelEligibleForWorkload,
} from "@/lib/cost-engine/tiers";
import type {
  CostEngineOptions,
  LedgerEntry,
  PortfolioCostSummary,
  WorkloadCostBreakdown,
} from "@/lib/cost-engine/types";
import { getModelOption } from "@/lib/models/catalog";
import type { ModelOption, WorkloadLine } from "@/types/workload";

export class CostEngineValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CostEngineValidationError";
  }
}

function validateWorkload(workload: WorkloadLine): ModelOption {
  if (
    !Number.isFinite(workload.monthlyRequests) ||
    workload.monthlyRequests < 0
  ) {
    throw new CostEngineValidationError(
      `Workload "${workload.name}" has invalid monthlyRequests.`
    );
  }
  if (
    !Number.isFinite(workload.avgInputTokens) ||
    workload.avgInputTokens < 0
  ) {
    throw new CostEngineValidationError(
      `Workload "${workload.name}" has invalid avgInputTokens.`
    );
  }
  if (
    !Number.isFinite(workload.avgOutputTokens) ||
    workload.avgOutputTokens < 0
  ) {
    throw new CostEngineValidationError(
      `Workload "${workload.name}" has invalid avgOutputTokens.`
    );
  }
  if (
    !Number.isFinite(workload.repeatedPrefixPct) ||
    workload.repeatedPrefixPct < 0 ||
    workload.repeatedPrefixPct > 100
  ) {
    throw new CostEngineValidationError(
      `Workload "${workload.name}" has invalid repeatedPrefixPct (must be 0-100).`
    );
  }
  if (
    !Number.isFinite(workload.batchEligiblePct) ||
    workload.batchEligiblePct < 0 ||
    workload.batchEligiblePct > 100
  ) {
    throw new CostEngineValidationError(
      `Workload "${workload.name}" has invalid batchEligiblePct (must be 0-100).`
    );
  }

  const currentModel = getModelOption(workload.modelId);
  if (!currentModel || currentModel.provider !== workload.provider) {
    throw new CostEngineValidationError(
      `Unsupported or mismatched model "${workload.modelId}" for provider "${workload.provider}".`
    );
  }

  if (
    !Number.isFinite(currentModel.pricing.inputPer1M) ||
    !Number.isFinite(currentModel.pricing.outputPer1M) ||
    currentModel.pricing.inputPer1M < 0 ||
    currentModel.pricing.outputPer1M < 0
  ) {
    throw new CostEngineValidationError(
      `Missing pricing data for model "${currentModel.id}".`
    );
  }

  return currentModel;
}

export function optimizeWorkload(
  workload: WorkloadLine,
  options: CostEngineOptions = {}
): WorkloadCostBreakdown {
  const currentModel = validateWorkload(workload);

  const routingEasySharePct = options.routingEasySharePct ?? 40;
  const cacheHitRatePct = options.cacheHitRatePct ?? 90;
  const committedCapacityDiscountPct =
    options.committedCapacityDiscountPct ?? 20;

  if (
    routingEasySharePct < 0 ||
    routingEasySharePct > 100 ||
    cacheHitRatePct < 0 ||
    cacheHitRatePct > 100 ||
    committedCapacityDiscountPct < 0 ||
    committedCapacityDiscountPct > 100
  ) {
    throw new CostEngineValidationError(
      "Engine percentage options must be between 0 and 100."
    );
  }

  // Step 0: Baseline cost
  const baseline = calculateModelMonthlyCost(
    workload.monthlyRequests,
    workload.avgInputTokens,
    workload.avgOutputTokens,
    currentModel
  );
  const baselineMonthlyCostUsd = baseline.totalCostUsd;
  const topAlternatives = getRankedAlternatives(
    workload,
    currentModel,
    baselineMonthlyCostUsd,
    3
  );

  // Short-circuit zero-volume workloads cleanly
  if (baselineMonthlyCostUsd === 0) {
    return {
      workloadId: workload.id,
      workloadName: workload.name,
      currency: "USD",
      currentProvider: currentModel.provider,
      currentModelId: currentModel.id,
      currentModelName: currentModel.name,
      recommendedModelId: currentModel.id,
      recommendedModelName: currentModel.name,
      baselineInputCostUsd: 0,
      baselineOutputCostUsd: 0,
      baselineMonthlyCostUsd: 0,
      optimizedMonthlyCostUsd: 0,
      totalMonthlySavingsUsd: 0,
      annualSavingsUsd: 0,
      savingsPct: 0,
      ledger: [],
      topAlternatives,
    };
  }

  const ledger: LedgerEntry[] = [];
  let remainingCostUsd = baselineMonthlyCostUsd;

  // Step 1: Model downgrade (strictly respecting qualityRequirement & taskType)
  let activeModel = currentModel;
  let activeInputCostUsd = baseline.inputCostUsd;
  let activeOutputCostUsd = baseline.outputCostUsd;

  const eligibleAlternatives = topAlternatives.filter((alt) => {
    const candidate = getModelOption(alt.modelId);
    return (
      candidate !== undefined &&
      isModelEligibleForWorkload(candidate, workload) &&
      alt.estimatedMonthlyCostUsd < baselineMonthlyCostUsd
    );
  });

  const bestAlternative = eligibleAlternatives[0];
  let downgradeSavingsUsd = 0;
  let downgradeExplanation = `Kept ${currentModel.name} (${currentModel.tier}) because no eligible alternative is cheaper under "${workload.qualityRequirement}".`;

  if (bestAlternative) {
    const candidateModel = getModelOption(bestAlternative.modelId);
    if (candidateModel) {
      activeModel = candidateModel;
      const nextCosts = calculateModelMonthlyCost(
        workload.monthlyRequests,
        workload.avgInputTokens,
        workload.avgOutputTokens,
        activeModel
      );
      activeInputCostUsd = nextCosts.inputCostUsd;
      activeOutputCostUsd = nextCosts.outputCostUsd;
      downgradeSavingsUsd = Math.max(
        0,
        baselineMonthlyCostUsd - nextCosts.totalCostUsd
      );
      remainingCostUsd = nextCosts.totalCostUsd;
      downgradeExplanation =
        workload.qualityRequirement === "must_stay_frontier"
          ? `Switched within flagship tier to ${activeModel.name} (${activeModel.provider}); quality bar "must stay frontier" preserved.`
          : `Downgraded to ${activeModel.name} (${activeModel.tier}); ${bestAlternative.tradeOff}`;
    }
  }

  ledger.push({
    lever: "model_downgrade",
    label: "Model tier right-sizing",
    applied: downgradeSavingsUsd > 0,
    eligibleTrafficPct: 100,
    incrementalSavingsUsd: downgradeSavingsUsd,
    remainingCostUsd,
    explanation: downgradeExplanation,
  });

  // Step 2: Prompt caching on activeModel (post-downgrade, never double-counted)
  let cachingSavingsUsd = 0;
  let cachingExplanation = "";
  const repeatedPrefixTokens =
    workload.avgInputTokens * (workload.repeatedPrefixPct / 100);
  const minCacheTokens = PROVIDER_MIN_CACHE_TOKENS[activeModel.provider];

  if (
    !activeModel.pricing.supportsPromptCaching ||
    activeModel.pricing.cacheReadPer1M === null ||
    minCacheTokens === null
  ) {
    cachingExplanation = `${activeModel.name} does not support prompt caching (${PROVIDER_CACHE_TTL_NOTE[activeModel.provider]}).`;
  } else if (workload.repeatedPrefixPct <= 0) {
    cachingExplanation = "0% repeated input prefix configured.";
  } else if (repeatedPrefixTokens < minCacheTokens) {
    cachingExplanation = `Repeated prefix (~${Math.round(repeatedPrefixTokens)} tokens) is below ${activeModel.provider}'s ${minCacheTokens}-token minimum cache threshold.`;
  } else {
    const totalPrefixTokens = workload.monthlyRequests * repeatedPrefixTokens;
    const standardPrefixCost = tokensToCostUsd(
      totalPrefixTokens,
      activeModel.pricing.inputPer1M
    );

    const hitFraction = cacheHitRatePct / 100;
    const writeFraction = 1 - hitFraction;
    const writePricePer1M =
      activeModel.pricing.cacheWritePer1M ?? activeModel.pricing.inputPer1M;

    const cachedPrefixCost =
      tokensToCostUsd(
        totalPrefixTokens * hitFraction,
        activeModel.pricing.cacheReadPer1M
      ) + tokensToCostUsd(totalPrefixTokens * writeFraction, writePricePer1M);

    cachingSavingsUsd = Math.max(0, standardPrefixCost - cachedPrefixCost);
    if (cachingSavingsUsd > 0) {
      // Adjust remaining input cost proportionally so batch & routing operate on post-cache spend
      const inputReductionRatio =
        activeInputCostUsd > 0
          ? Math.max(0, (activeInputCostUsd - cachingSavingsUsd) / activeInputCostUsd)
          : 1;
      activeInputCostUsd = Math.max(0, activeInputCostUsd - cachingSavingsUsd);
      remainingCostUsd = Math.max(0, remainingCostUsd - cachingSavingsUsd);
      void inputReductionRatio;
      cachingExplanation = `Cached ${workload.repeatedPrefixPct}% repeated prefix (${Math.round(repeatedPrefixTokens)} tokens) at ${cacheHitRatePct}% hit rate on ${activeModel.name}. ${PROVIDER_CACHE_TTL_NOTE[activeModel.provider]}.`;
    } else {
      cachingExplanation = "Cache write overhead offsets read savings at this hit rate.";
    }
  }

  ledger.push({
    lever: "prompt_caching",
    label: "Prompt prefix caching",
    applied: cachingSavingsUsd > 0,
    eligibleTrafficPct:
      cachingSavingsUsd > 0 ? workload.repeatedPrefixPct : 0,
    incrementalSavingsUsd: cachingSavingsUsd,
    remainingCostUsd,
    explanation: cachingExplanation,
  });

  // Step 3: Batch processing on remainingCostUsd * batchEligiblePct
  let batchSavingsUsd = 0;
  let batchExplanation = "";
  const batchShare = workload.batchEligiblePct / 100;

  if (workload.batchEligiblePct <= 0) {
    batchExplanation = "0% of traffic marked eligible for 24-hour batch processing.";
  } else if (
    !activeModel.pricing.supportsBatch ||
    activeModel.pricing.batchDiscountPct <= 0
  ) {
    batchExplanation = `${activeModel.name} does not offer a Batch API discount (${activeModel.limitations}).`;
  } else {
    const batchDiscount = activeModel.pricing.batchDiscountPct / 100;
    const batchSliceCost = remainingCostUsd * batchShare;
    batchSavingsUsd = batchSliceCost * batchDiscount;
    remainingCostUsd = Math.max(0, remainingCostUsd - batchSavingsUsd);
    batchExplanation = `Applied ${activeModel.pricing.batchDiscountPct}% Batch API discount to ${workload.batchEligiblePct}% async-eligible traffic on remaining post-cache spend.`;
  }

  ledger.push({
    lever: "batch_processing",
    label: "24-hour batch pricing",
    applied: batchSavingsUsd > 0,
    eligibleTrafficPct: batchSavingsUsd > 0 ? workload.batchEligiblePct : 0,
    incrementalSavingsUsd: batchSavingsUsd,
    remainingCostUsd,
    explanation: batchExplanation,
  });

  // Step 4: Intelligent routing on remaining NON-BATCH traffic only
  let routingSavingsUsd = 0;
  let routingExplanation = "";
  const realTimeShare = 1 - batchShare;
  const effectiveRoutedShare = realTimeShare * (routingEasySharePct / 100);

  if (realTimeShare <= 0) {
    routingExplanation = "100% of traffic is already batch-processed; no real-time slice left to route.";
  } else if (workload.qualityRequirement === "must_stay_frontier") {
    routingExplanation = `Routing disabled because quality requirement is "must stay frontier".`;
  } else if (activeModel.tier === "smallest") {
    routingExplanation = `${activeModel.name} is already in the smallest tier; routing to a smaller tier is not applicable.`;
  } else {
    const smallModel = getCheapestSmallModel(workload);
    if (!smallModel) {
      routingExplanation = "No smallest-tier model meets the context window requirement.";
    } else {
      // Compute the post-batch real-time cost slice
      const postBatchRealTimeCost =
        (activeInputCostUsd + activeOutputCostUsd) * realTimeShare;
      const routedSliceCurrentCost =
        postBatchRealTimeCost * (routingEasySharePct / 100);

      const smallModelFullCost = calculateModelMonthlyCost(
        workload.monthlyRequests * effectiveRoutedShare,
        workload.avgInputTokens,
        workload.avgOutputTokens,
        smallModel
      ).totalCostUsd;

      routingSavingsUsd = Math.max(
        0,
        routedSliceCurrentCost - smallModelFullCost
      );

      if (routingSavingsUsd > 0) {
        remainingCostUsd = Math.max(0, remainingCostUsd - routingSavingsUsd);
        routingExplanation = `Routed ${routingEasySharePct}% of real-time requests (${Math.round(effectiveRoutedShare * 100)}% of total traffic) to ${smallModel.name}, keeping ${100 - routingEasySharePct}% on ${activeModel.name}.`;
      } else {
        routingExplanation = `${activeModel.name} is already cheaper than or equal to ${smallModel.name} after caching.`;
      }
    }
  }

  ledger.push({
    lever: "intelligent_routing",
    label: "Intelligent request routing",
    applied: routingSavingsUsd > 0,
    eligibleTrafficPct:
      routingSavingsUsd > 0 ? Math.round(effectiveRoutedShare * 100) : 0,
    incrementalSavingsUsd: routingSavingsUsd,
    remainingCostUsd,
    explanation: routingExplanation,
  });

  // Step 5: Assumed 20% committed capacity discount on remaining spend
  const committedSavingsUsd =
    remainingCostUsd * (committedCapacityDiscountPct / 100);
  remainingCostUsd = Math.max(0, remainingCostUsd - committedSavingsUsd);

  ledger.push({
    lever: "committed_capacity",
    label: "Committed capacity discount (Assumed)",
    applied: committedSavingsUsd > 0,
    eligibleTrafficPct: 100,
    incrementalSavingsUsd: committedSavingsUsd,
    remainingCostUsd,
    isAssumedContractDiscount: true,
    explanation: `Assignment assumption: flat ${committedCapacityDiscountPct}% Meterline committed-capacity discount applied to remaining post-optimization spend (not a verified contract quote).`,
  });

  const totalMonthlySavingsUsd = Math.max(
    0,
    baselineMonthlyCostUsd - remainingCostUsd
  );
  const annualSavingsUsd = totalMonthlySavingsUsd * 12;
  const savingsPct =
    baselineMonthlyCostUsd > 0
      ? (totalMonthlySavingsUsd / baselineMonthlyCostUsd) * 100
      : 0;

  return {
    workloadId: workload.id,
    workloadName: workload.name,
    currency: "USD",
    currentProvider: currentModel.provider,
    currentModelId: currentModel.id,
    currentModelName: currentModel.name,
    recommendedModelId: activeModel.id,
    recommendedModelName: activeModel.name,
    baselineInputCostUsd: baseline.inputCostUsd,
    baselineOutputCostUsd: baseline.outputCostUsd,
    baselineMonthlyCostUsd,
    optimizedMonthlyCostUsd: remainingCostUsd,
    totalMonthlySavingsUsd,
    annualSavingsUsd,
    savingsPct,
    ledger,
    topAlternatives,
  };
}

export function optimizePortfolio(
  workloads: WorkloadLine[],
  options: CostEngineOptions = {}
): PortfolioCostSummary {
  const breakdowns = workloads.map((w) => optimizeWorkload(w, options));

  const currentMonthlyCostUsd = breakdowns.reduce(
    (sum, item) => sum + item.baselineMonthlyCostUsd,
    0
  );
  const optimizedMonthlyCostUsd = breakdowns.reduce(
    (sum, item) => sum + item.optimizedMonthlyCostUsd,
    0
  );
  const totalMonthlySavingsUsd = Math.max(
    0,
    currentMonthlyCostUsd - optimizedMonthlyCostUsd
  );

  const sumLever = (leverId: WorkloadCostBreakdown["ledger"][number]["lever"]) =>
    breakdowns.reduce((sum, item) => {
      const entry = item.ledger.find((l) => l.lever === leverId);
      return sum + (entry?.incrementalSavingsUsd ?? 0);
    }, 0);

  return {
    currency: "USD",
    currentMonthlyCostUsd,
    optimizedMonthlyCostUsd,
    totalMonthlySavingsUsd,
    annualSavingsUsd: totalMonthlySavingsUsd * 12,
    savingsPct:
      currentMonthlyCostUsd > 0
        ? (totalMonthlySavingsUsd / currentMonthlyCostUsd) * 100
        : 0,
    leverTotalsUsd: {
      modelDowngradeUsd: sumLever("model_downgrade"),
      promptCachingUsd: sumLever("prompt_caching"),
      batchProcessingUsd: sumLever("batch_processing"),
      intelligentRoutingUsd: sumLever("intelligent_routing"),
      committedCapacityUsd: sumLever("committed_capacity"),
    },
    workloads: breakdowns,
  };
}
