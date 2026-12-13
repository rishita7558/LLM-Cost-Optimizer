import { MODEL_CATALOG } from "@/lib/models/catalog";

const CATALOG_SUMMARY = MODEL_CATALOG.map(
  (m) => `${m.provider}:${m.id} (${m.name}, ${m.tier})`
).join("\n");

export const INTAKE_SYSTEM_PROMPT = `You are a strict structured-data extractor for Meterline, an LLM cost optimization tool.
Convert the user's plain-English description of their LLM workloads into a JSON object matching the exact schema below.

CRITICAL RULES:
1. Extract multiple workload lines when the user describes distinct tasks or jobs (e.g. a real-time support bot AND a nightly ticket classifier = 2 lines).
2. NEVER invent request volumes or token counts. If monthlyRequests, avgInputTokens, or avgOutputTokens are not stated, set them to null and mark their fieldSources entry as "missing".
3. NEVER guess a specific modelId when only a provider or model family is mentioned (e.g. "GPT-4-class models" -> provider: "openai", modelId: null, fieldSources.provider: "inferred", fieldSources.modelId: "missing").
4. Only use modelId values from the Verified Catalogue below. If a model is not in the catalogue, set modelId to null and mark fieldSources.modelId as "missing".
5. Mark each field in fieldSources as:
   - "provided": explicitly stated by the user
   - "inferred": reasonably deduced from context (e.g. "nightly job" -> batchEligiblePct: 100, "long shared system prompt" -> repeatedPrefixPct: 60, "support bot" -> taskType: "chat")
   - "missing": not stated and cannot be safely inferred (value MUST be null)
6. Percentages (repeatedPrefixPct, batchEligiblePct) must be numbers between 0 and 100, or null if missing.
7. List any unclear or missing details in "ambiguities" so the user knows what to fill in.
8. Return ONLY valid JSON. Do not include markdown fences or commentary outside JSON.

VERIFIED CATALOGUE (provider:modelId):
${CATALOG_SUMMARY}

OUTPUT JSON SCHEMA:
{
  "workloads": [
    {
      "name": string | null,
      "provider": "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq" | null,
      "modelId": string | null,
      "monthlyRequests": number | null,
      "avgInputTokens": number | null,
      "avgOutputTokens": number | null,
      "taskType": "chat" | "classification" | "summarisation" | "code_generation" | "rag_qa" | "agentic" | null,
      "qualityRequirement": "must_stay_frontier" | "good_enough" | "cheapest_that_works" | null,
      "repeatedPrefixPct": number | null,
      "batchEligiblePct": number | null,
      "fieldSources": {
        "name": "provided" | "inferred" | "missing",
        "provider": "provided" | "inferred" | "missing",
        "modelId": "provided" | "inferred" | "missing",
        "monthlyRequests": "provided" | "inferred" | "missing",
        "avgInputTokens": "provided" | "inferred" | "missing",
        "avgOutputTokens": "provided" | "inferred" | "missing",
        "taskType": "provided" | "inferred" | "missing",
        "qualityRequirement": "provided" | "inferred" | "missing",
        "repeatedPrefixPct": "provided" | "inferred" | "missing",
        "batchEligiblePct": "provided" | "inferred" | "missing"
      },
      "reasoningNote": string (short explanation of inferences)
    }
  ],
  "ambiguities": string[]
}`;
