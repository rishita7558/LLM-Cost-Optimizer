import type {
  ModelOption,
  ProviderId,
  QualityRequirement,
  TaskType,
} from "@/types/workload";

export interface ProviderMetadata {
  id: ProviderId;
  name: string;
  description: string;
}

export const PROVIDERS: readonly ProviderMetadata[] = [
  {
    id: "openai",
    name: "OpenAI",
    description: "GPT-4o, GPT-4.1, and o-series models",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    description: "Claude Opus, Sonnet, and Haiku models",
  },
  {
    id: "google",
    name: "Google Gemini",
    description: "Gemini Pro and Flash models",
  },
  {
    id: "mistral",
    name: "Mistral",
    description: "Mistral Large, Medium, and Small models",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    description: "DeepSeek Reasoner and Chat models",
  },
  {
    id: "groq",
    name: "Groq (Hosted Open-Weight)",
    description: "Llama and Qwen open-weight models on Groq",
  },
] as const;

/**
 * Day 1 model catalog for workload selection.
 * Official per-token pricing and benchmark tier placements will be added
 * in the deterministic cost engine milestone (PRICING_SOURCES.md & MODEL_TIERS.md).
 */
export const MODEL_CATALOG: readonly ModelOption[] = [
  // OpenAI
  { id: "gpt-4.1", provider: "openai", name: "GPT-4.1", tier: "flagship" },
  { id: "gpt-4o", provider: "openai", name: "GPT-4o", tier: "mid-tier" },
  { id: "gpt-4o-mini", provider: "openai", name: "GPT-4o mini", tier: "smallest" },

  // Anthropic
  { id: "claude-opus-4", provider: "anthropic", name: "Claude Opus 4", tier: "flagship" },
  { id: "claude-sonnet-4", provider: "anthropic", name: "Claude Sonnet 4", tier: "mid-tier" },
  { id: "claude-3.5-haiku", provider: "anthropic", name: "Claude 3.5 Haiku", tier: "smallest" },

  // Google Gemini
  { id: "gemini-2.5-pro", provider: "google", name: "Gemini 2.5 Pro", tier: "flagship" },
  { id: "gemini-2.5-flash", provider: "google", name: "Gemini 2.5 Flash", tier: "mid-tier" },
  { id: "gemini-2.0-flash-lite", provider: "google", name: "Gemini 2.0 Flash-Lite", tier: "smallest" },

  // Mistral
  { id: "mistral-large-latest", provider: "mistral", name: "Mistral Large", tier: "flagship" },
  { id: "mistral-medium-latest", provider: "mistral", name: "Mistral Medium", tier: "mid-tier" },
  { id: "mistral-small-latest", provider: "mistral", name: "Mistral Small", tier: "smallest" },

  // DeepSeek
  { id: "deepseek-reasoner", provider: "deepseek", name: "DeepSeek R1 (Reasoner)", tier: "flagship" },
  { id: "deepseek-chat", provider: "deepseek", name: "DeepSeek V3 (Chat)", tier: "mid-tier" },
  { id: "deepseek-chat-lite", provider: "deepseek", name: "DeepSeek Distill 8B", tier: "smallest" },

  // Groq (Hosted Open-Weight)
  { id: "llama-3.3-70b-versatile", provider: "groq", name: "Llama 3.3 70B", tier: "flagship" },
  { id: "llama-3.1-70b-specdec", provider: "groq", name: "Llama 3.1 70B SpecDec", tier: "mid-tier" },
  { id: "llama-3.1-8b-instant", provider: "groq", name: "Llama 3.1 8B Instant", tier: "smallest" },
] as const;

export const TASK_TYPE_LABELS: Record<TaskType, { label: string; hint: string }> = {
  chat: {
    label: "Chat & Support",
    hint: "Conversational assistants, customer support bots",
  },
  classification: {
    label: "Classification / Extraction",
    hint: "Tagging, routing, sentiment, JSON entity extraction",
  },
  summarisation: {
    label: "Summarisation",
    hint: "Meeting notes, ticket digests, document summaries",
  },
  code_generation: {
    label: "Code Generation",
    hint: "Autocomplete, PR review, test synthesis",
  },
  rag_qa: {
    label: "RAG / Q&A",
    hint: "Grounded answers over retrieved knowledge base chunks",
  },
  agentic: {
    label: "Agentic / Multi-step",
    hint: "Tool calling, planning, multi-turn workflows",
  },
};

export const QUALITY_REQUIREMENT_LABELS: Record<
  QualityRequirement,
  { label: string; description: string }
> = {
  must_stay_frontier: {
    label: "Must stay frontier",
    description: "Requires top-tier reasoning; optimize via caching, batch, or routing",
  },
  good_enough: {
    label: "Good enough is fine",
    description: "Mid-tier models are acceptable if accuracy remains high",
  },
  cheapest_that_works: {
    label: "Cheapest that works",
    description: "Prioritize maximum cost reduction with smallest capable model",
  },
};

export function getModelsByProvider(provider: ProviderId): ModelOption[] {
  return MODEL_CATALOG.filter((model) => model.provider === provider);
}

export function getProviderName(provider: ProviderId): string {
  return PROVIDERS.find((p) => p.id === provider)?.name ?? provider;
}

export function getModelOption(modelId: string): ModelOption | undefined {
  return MODEL_CATALOG.find((m) => m.id === modelId);
}
