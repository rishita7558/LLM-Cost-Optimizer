import type { ModelTier, ProviderId } from "@/types/workload";

export type OptimizationLeverId =
  | "model_downgrade"
  | "prompt_caching"
  | "batch_processing"
  | "intelligent_routing"
  | "committed_capacity";

export interface LedgerEntry {
  lever: OptimizationLeverId;
  label: string;
  applied: boolean;
  eligibleTrafficPct: number;
  incrementalSavingsUsd: number;
  remainingCostUsd: number;
  explanation: string;
  isAssumedContractDiscount?: boolean;
}

export interface ModelComparisonOption {
  modelId: string;
  modelName: string;
  provider: ProviderId;
  providerName: string;
  tier: ModelTier;
  estimatedMonthlyCostUsd: number;
  monthlySavingsVsCurrentUsd: number;
  suitability: string;
  tradeOff: string;
  supportingEvidence: string;
}

export interface WorkloadCostBreakdown {
  workloadId: string;
  workloadName: string;
  currency: "USD";
  currentProvider: ProviderId;
  currentModelId: string;
  currentModelName: string;
  recommendedModelId: string;
  recommendedModelName: string;
  baselineInputCostUsd: number;
  baselineOutputCostUsd: number;
  baselineMonthlyCostUsd: number;
  optimizedMonthlyCostUsd: number;
  totalMonthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPct: number;
  ledger: LedgerEntry[];
  topAlternatives: ModelComparisonOption[];
}

export interface LeverTotals {
  modelDowngradeUsd: number;
  promptCachingUsd: number;
  batchProcessingUsd: number;
  intelligentRoutingUsd: number;
  committedCapacityUsd: number;
}

export interface PortfolioCostSummary {
  currency: "USD";
  currentMonthlyCostUsd: number;
  optimizedMonthlyCostUsd: number;
  totalMonthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPct: number;
  leverTotalsUsd: LeverTotals;
  workloads: WorkloadCostBreakdown[];
}

export interface CostEngineOptions {
  /** Percentage of non-batch requests routed to a small model (0-100). Default: 40. */
  routingEasySharePct?: number;
  /** Cache hit rate on eligible repeated prefixes (0-100). Default: 90. */
  cacheHitRatePct?: number;
  /** Assumed Meterline committed capacity discount (0-100). Default: 20. */
  committedCapacityDiscountPct?: number;
}
