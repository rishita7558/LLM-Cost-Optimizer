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
    description: "GPT-4.1 and GPT-4o model families",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    description: "Claude 5.5 Opus, Sonnet, and Haiku models",
  },
  {
    id: "google",
    name: "Google Gemini",
    description: "Gemini 2.5 Pro, Flash, and Flash-Lite models",
  },
  {
    id: "mistral",
    name: "Mistral",
    description: "Mistral Large 4, Small 4, and Ministral 3 models",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    description: "DeepSeek V4 Pro and Flash (Peak & Off-Peak pricing)",
  },
  {
    id: "groq",
    name: "Groq (Hosted Open-Weight)",
    description: "Llama 3.1, 3.3, and Llama 4 models on Groq LPU",
  },
] as const;

/**
 * Centralized, verified model catalogue (prices in USD per 1M tokens).
 * Every rate traces to official provider documentation listed in PRICING_SOURCES.md.
 */
export const MODEL_CATALOG: readonly ModelOption[] = [
  // OpenAI
  {
    id: "gpt-4.1",
    provider: "openai",
    name: "GPT-4.1",
    tier: "flagship",
    contextWindow: 1_047_576,
    pricing: {
      inputPer1M: 2.0,
      outputPer1M: 8.0,
      cacheReadPer1M: 0.5,
      cacheWritePer1M: null,
      supportsPromptCaching: true,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://openai.com/api/pricing/",
    lastVerified: "2026-12-13",
    limitations:
      "Prompt caching is automatic for repeated prefixes >= 1,024 tokens; Batch API targets 24h turnaround.",
  },
  {
    id: "gpt-4.1-mini",
    provider: "openai",
    name: "GPT-4.1 mini",
    tier: "mid-tier",
    contextWindow: 1_047_576,
    pricing: {
      inputPer1M: 0.4,
      outputPer1M: 1.6,
      cacheReadPer1M: 0.1,
      cacheWritePer1M: null,
      supportsPromptCaching: true,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://openai.com/api/pricing/",
    lastVerified: "2026-12-13",
    limitations:
      "Automatic prompt caching on >= 1,024-token prefixes; 50% off via Batch API.",
  },
  {
    id: "gpt-4o-mini",
    provider: "openai",
    name: "GPT-4o mini",
    tier: "smallest",
    contextWindow: 128_000,
    pricing: {
      inputPer1M: 0.15,
      outputPer1M: 0.6,
      cacheReadPer1M: 0.075,
      cacheWritePer1M: null,
      supportsPromptCaching: true,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://openai.com/api/pricing/",
    lastVerified: "2026-12-13",
    limitations:
      "128k context cap; 50% cache read discount and 50% Batch API discount.",
  },

  // Anthropic
  {
    id: "claude-opus-5-5",
    provider: "anthropic",
    name: "Claude Opus 5.5",
    tier: "flagship",
    contextWindow: 200_000,
    pricing: {
      inputPer1M: 4.0,
      outputPer1M: 20.0,
      cacheReadPer1M: 0.2,
      cacheWritePer1M: 5.0,
      supportsPromptCaching: true,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://www.anthropic.com/pricing",
    lastVerified: "2026-12-13",
    limitations:
      "5-min TTL cache write costs 1.25x base input ($5.00/1M); cache reads are 0.05x ($0.20/1M). Batch API is 50% off.",
  },
  {
    id: "claude-sonnet-5-5",
    provider: "anthropic",
    name: "Claude Sonnet 5.5",
    tier: "mid-tier",
    contextWindow: 200_000,
    pricing: {
      inputPer1M: 2.0,
      outputPer1M: 10.0,
      cacheReadPer1M: 0.1,
      cacheWritePer1M: 2.5,
      supportsPromptCaching: true,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://www.anthropic.com/pricing",
    lastVerified: "2026-12-13",
    limitations:
      "5-min TTL cache write costs $2.50/1M; cache reads $0.10/1M. Message Batches API gives 50% off.",
  },
  {
    id: "claude-haiku-5-5",
    provider: "anthropic",
    name: "Claude Haiku 5.5",
    tier: "smallest",
    contextWindow: 200_000,
    pricing: {
      inputPer1M: 0.1,
      outputPer1M: 0.5,
      cacheReadPer1M: 0.01,
      cacheWritePer1M: 0.125,
      supportsPromptCaching: true,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://www.anthropic.com/pricing",
    lastVerified: "2026-12-13",
    limitations:
      "Base rate applies to prompts <= 100k tokens ($0.50 in / $2.50 out above 100k). Batch API is 50% off.",
  },

  // Google Gemini
  {
    id: "gemini-2.5-pro",
    provider: "google",
    name: "Gemini 2.5 Pro",
    tier: "flagship",
    contextWindow: 1_048_576,
    pricing: {
      inputPer1M: 1.25,
      outputPer1M: 10.0,
      cacheReadPer1M: 0.125,
      cacheWritePer1M: null,
      supportsPromptCaching: true,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerified: "2026-12-13",
    limitations:
      "Standard rate shown is for prompts <= 200k tokens ($2.50 in / $15.00 out above 200k). Explicit context caching has storage fees.",
  },
  {
    id: "gemini-2.5-flash",
    provider: "google",
    name: "Gemini 2.5 Flash",
    tier: "mid-tier",
    contextWindow: 1_048_576,
    pricing: {
      inputPer1M: 0.3,
      outputPer1M: 2.5,
      cacheReadPer1M: 0.03,
      cacheWritePer1M: null,
      supportsPromptCaching: true,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerified: "2026-12-13",
    limitations:
      "Output rate includes thinking tokens when reasoning is enabled. Batch API offers 50% off.",
  },
  {
    id: "gemini-2.5-flash-lite",
    provider: "google",
    name: "Gemini 2.5 Flash-Lite",
    tier: "smallest",
    contextWindow: 1_048_576,
    pricing: {
      inputPer1M: 0.1,
      outputPer1M: 0.4,
      cacheReadPer1M: 0.01,
      cacheWritePer1M: null,
      supportsPromptCaching: true,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerified: "2026-12-13",
    limitations:
      "90% cache read discount via implicit/explicit context caching; 50% Batch API discount.",
  },

  // Mistral
  {
    id: "mistral-large-4",
    provider: "mistral",
    name: "Mistral Large 4",
    tier: "flagship",
    contextWindow: 128_000,
    pricing: {
      inputPer1M: 0.7,
      outputPer1M: 2.1,
      cacheReadPer1M: 0.07,
      cacheWritePer1M: null,
      supportsPromptCaching: true,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://mistral.ai/pricing/",
    lastVerified: "2026-12-13",
    limitations:
      "EU regional endpoints carry ~10% premium; supports prompt caching ($0.07/1M read) and Batch API.",
  },
  {
    id: "mistral-small-4",
    provider: "mistral",
    name: "Mistral Small 4",
    tier: "mid-tier",
    contextWindow: 128_000,
    pricing: {
      inputPer1M: 0.15,
      outputPer1M: 0.6,
      cacheReadPer1M: null,
      cacheWritePer1M: null,
      supportsPromptCaching: false,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://mistral.ai/pricing/",
    lastVerified: "2026-12-13",
    limitations:
      "Prompt caching is not supported on Mistral Small 4; Batch API provides 50% discount.",
  },
  {
    id: "ministral-3-3b",
    provider: "mistral",
    name: "Ministral 3 3B",
    tier: "smallest",
    contextWindow: 128_000,
    pricing: {
      inputPer1M: 0.1,
      outputPer1M: 0.1,
      cacheReadPer1M: null,
      cacheWritePer1M: null,
      supportsPromptCaching: false,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://mistral.ai/pricing/",
    lastVerified: "2026-12-13",
    limitations:
      "No prompt caching support; symmetric $0.10/1M input and output pricing.",
  },

  // DeepSeek
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    name: "DeepSeek V4 Pro (Peak)",
    tier: "flagship",
    contextWindow: 128_000,
    pricing: {
      inputPer1M: 1.32,
      outputPer1M: 3.96,
      cacheReadPer1M: 0.044,
      cacheWritePer1M: null,
      supportsPromptCaching: true,
      batchDiscountPct: 0,
      supportsBatch: false,
    },
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    lastVerified: "2026-12-13",
    limitations:
      "Peak weekday rate shown ($0.66 in / $1.98 out during off-peak UTC hours). No separate Batch API; schedule async jobs off-peak for 50% savings.",
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    name: "DeepSeek Flash (Peak)",
    tier: "mid-tier",
    contextWindow: 128_000,
    pricing: {
      inputPer1M: 0.3,
      outputPer1M: 1.2,
      cacheReadPer1M: 0.006,
      cacheWritePer1M: null,
      supportsPromptCaching: true,
      batchDiscountPct: 0,
      supportsBatch: false,
    },
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    lastVerified: "2026-12-13",
    limitations:
      "Peak rate shown. Automatic context caching lowers cache-hit input to $0.006/1M. No dedicated Batch API.",
  },
  {
    id: "deepseek-flash-offpeak",
    provider: "deepseek",
    name: "DeepSeek Flash (Off-Peak)",
    tier: "smallest",
    contextWindow: 128_000,
    pricing: {
      inputPer1M: 0.15,
      outputPer1M: 0.6,
      cacheReadPer1M: 0.003,
      cacheWritePer1M: null,
      supportsPromptCaching: true,
      batchDiscountPct: 0,
      supportsBatch: false,
    },
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    lastVerified: "2026-12-13",
    limitations:
      "50% off-peak pricing applies outside 01:00–04:00 and 06:00–10:00 UTC weekdays (and all weekends).",
  },

  // Groq (Hosted Open-Weight)
  {
    id: "llama-3.3-70b-versatile",
    provider: "groq",
    name: "Llama 3.3 70B",
    tier: "flagship",
    contextWindow: 128_000,
    pricing: {
      inputPer1M: 0.59,
      outputPer1M: 0.79,
      cacheReadPer1M: null,
      cacheWritePer1M: null,
      supportsPromptCaching: false,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://groq.com/pricing/",
    lastVerified: "2026-12-13",
    limitations:
      "No prompt caching on Groq; Batch API provides a 50% discount for async jobs.",
  },
  {
    id: "llama-4-maverick-17b-128e-instruct",
    provider: "groq",
    name: "Llama 4 Maverick 17B",
    tier: "mid-tier",
    contextWindow: 128_000,
    pricing: {
      inputPer1M: 0.2,
      outputPer1M: 0.6,
      cacheReadPer1M: null,
      cacheWritePer1M: null,
      supportsPromptCaching: false,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://groq.com/pricing/",
    lastVerified: "2026-12-13",
    limitations:
      "No prompt caching on Groq; Batch API provides a 50% discount.",
  },
  {
    id: "llama-3.1-8b-instant",
    provider: "groq",
    name: "Llama 3.1 8B Instant",
    tier: "smallest",
    contextWindow: 128_000,
    pricing: {
      inputPer1M: 0.05,
      outputPer1M: 0.08,
      cacheReadPer1M: null,
      cacheWritePer1M: null,
      supportsPromptCaching: false,
      batchDiscountPct: 50,
      supportsBatch: true,
    },
    pricingUrl: "https://groq.com/pricing/",
    lastVerified: "2026-12-13",
    limitations:
      "No prompt caching; ultra-low latency 8B open-weight model with 50% Batch API discount.",
  },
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
