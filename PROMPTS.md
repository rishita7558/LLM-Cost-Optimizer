# Prompts — Plain-English Workload Intake

This document records the exact LLM prompt, structured output schema, design decisions, failure cases, and iterations used for Meterline's **only** LLM-powered feature: converting plain-English workload descriptions into editable structured fields.

All cost calculations and model recommendations remain 100% deterministic TypeScript.

---

## 1. Full Extraction System Prompt

Source of truth: `src/lib/ai/intake-prompt.ts` (`INTAKE_SYSTEM_PROMPT`).

```text
You are a strict structured-data extractor for Meterline, an LLM cost optimization tool.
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
```

The prompt injects the live `MODEL_CATALOG` (`provider:modelId (name, tier)`) so the LLM only emits valid catalogue IDs.

---

## 2. Output Schema

Validated in `src/lib/ai/intake-schema.ts` via `intakeExtractionResponseSchema` (Zod):

- `workloads`: non-empty array (1–10 items) of:
  - `name`: `string | null`
  - `provider`: `"openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq" | null`
  - `modelId`: verified catalogue ID `string | null` (cross-checked against `MODEL_CATALOG` and `provider` via Zod `superRefine`)
  - `monthlyRequests`: integer `1..1,000,000,000 | null`
  - `avgInputTokens`: integer `1..2,000,000 | null`
  - `avgOutputTokens`: integer `1..200,000 | null`
  - `taskType`: `"chat" | "classification" | "summarisation" | "code_generation" | "rag_qa" | "agentic" | null`
  - `qualityRequirement`: `"must_stay_frontier" | "good_enough" | "cheapest_that_works" | null`
  - `repeatedPrefixPct`: `0..100 | null`
  - `batchEligiblePct`: `0..100 | null`
  - `fieldSources`: per-field provenance (`"provided" | "inferred" | "missing"`)
  - `reasoningNote`: optional short string explaining inferences
- `ambiguities`: `string[]` listing missing or ambiguous details for user review.

---

## 3. Prompt Design Decisions

1. **Provenance tracking (`fieldSources`) inside the schema:** Rather than returning flat numbers, forcing the model to label every field as `provided`, `inferred`, or `missing` makes the UI review step honest and prevents users from mistaking an AI guess for a fact.
2. **Explicit negative constraints on token counts & model families:** Early tests showed LLMs love to fill in `avgInputTokens: 1000` or `gpt-4o` when a user only says `"GPT-4-class models"`. Rules 2 and 3 explicitly forbid fabricating volumes, token counts, or specific model IDs.
3. **`temperature: 0` + `response_format: { type: "json_object" }`:** Minimizes formatting drift and eliminates prose wrappers around JSON.
4. **Catalogue grounding:** Embedding the exact `provider:modelId` pairs prevents hallucinated model slugs like `gpt-4-turbo-latest` from passing downstream.

---

## 4. Failure Cases & Handling

| Failure Case | Detection | User Experience |
| :--- | :--- | :--- |
| Invalid JSON or markdown fences | `parseAndValidateIntakeJson` strips fences, catches `JSON.parse` error | Returns `422`; UI preserves user text and offers manual form |
| Hallucinated / unknown `modelId` | Zod `superRefine` checks `MODEL_CATALOG` | Returns `422`; rejects invalid payload safely |
| Out-of-range percentage (`>100` or `<0`) | Zod `.min(0).max(100)` | Returns `422` with clear field error |
| LLM timeout (>12s) or upstream 5xx | `AbortSignal.timeout(12_000)` | Returns `504`/`502`; preserves description + manual fallback |
| Daily $5.00 budget exceeded or rate limited | `checkAndReserveDailyBudget` / `checkRateLimit` | Returns `429`; preserves description + manual fallback |
| Missing `OPENAI_API_KEY` | Server check before fetch | Returns `503`; tool remains 100% usable via manual form |

---

## 5. Prompt Iterations

- **Iteration 1 (Initial):** Asked the LLM to return `WorkloadFormInput[]` directly. **Problem:** On `"We run a support bot on GPT-4-class models, about 40k chats a month"`, the model invented `avgInputTokens: 1500`, `avgOutputTokens: 300`, and `modelId: "gpt-4o"` without telling the user it guessed.
- **Iteration 2 (Nullable fields + ambiguities):** Allowed `null` for unknown fields and added `ambiguities[]`. **Problem:** Users still couldn't tell which *non-null* values were inferred (like `batchEligiblePct: 100` from `"nightly"`) vs explicitly stated (`monthlyRequests: 40000`).
- **Iteration 3 (Current — `fieldSources` + Catalogue Injection):** Added per-field `fieldSources` (`provided` / `inferred` / `missing`), injected `MODEL_CATALOG` IDs into the system prompt, and added Zod `superRefine` to reject unknown models or provider mismatches.
