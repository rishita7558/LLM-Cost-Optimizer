export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type ModelTier = "flagship" | "mid-tier" | "smallest";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export interface ModelPricing {
  inputPer1M: number;
  outputPer1M: number;
  cacheReadPer1M: number | null;
  cacheWritePer1M: number | null;
  supportsPromptCaching: boolean;
  batchDiscountPct: number;
  supportsBatch: boolean;
}

export interface ModelOption {
  id: string;
  provider: ProviderId;
  name: string;
  tier: ModelTier;
  contextWindow: number | null;
  pricing: ModelPricing;
  pricingUrl: string;
  lastVerified: string;
  limitations: string;
}

export interface WorkloadLine {
  id: string;
  name: string;
  provider: ProviderId;
  modelId: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPct: number;
  batchEligiblePct: number;
  updatedAt: string;
}

export type WorkloadFormInput = Omit<WorkloadLine, "id" | "updatedAt">;
