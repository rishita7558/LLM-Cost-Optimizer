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

export interface ModelOption {
  id: string;
  provider: ProviderId;
  name: string;
  tier: ModelTier;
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
