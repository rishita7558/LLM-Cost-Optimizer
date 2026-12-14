# Automated Tests — Meterline LLM Cost Optimizer

All automated unit tests run via **Vitest** (`npm test`). Minimum assignment requirement: 8+ tests (at least 5 on the cost engine including a no-double-counting proof, and at least 2 on validating LLM intake output).

## How to Run

```bash
npm test
```

## Test Suite Inventory (31 Tests Total)

### 1. `tests/cost-engine.test.ts` — Deterministic Cost Engine (14 tests)

- **Input token cost:** Verifies `Monthly requests × Avg input tokens × Input price per token` using `gpt-4.1` (`$2.00/1M`).
- **Output token cost:** Verifies `Monthly requests × Avg output tokens × Output price per token` using `gpt-4.1` (`$8.00/1M`).
- **Model downgrade & quality bar:** Confirms `must_stay_frontier` never silently downgrades below `flagship`, while `cheapest_that_works` recommends `smallest`.
- **Prompt caching:** Verifies provider-specific prefix thresholds (`1,024` tokens), cache read/write math, and `$0` savings when prefix is below threshold or provider (`groq`) lacks caching.
- **Batch pricing:** Confirms batch discount applies only to `batchEligiblePct` of remaining spend and skips providers without a Batch API.
- **Intelligent routing:** Verifies configurable `routingEasySharePct` applies only to non-batch, non-smallest, non-frontier traffic.
- **Committed capacity:** Verifies the assumed flat `20%` Meterline discount on remaining post-optimization spend.
- **No double-counting (ledger invariant):** Proves `baselineMonthlyCostUsd - sum(ledger.incrementalSavingsUsd) === optimizedMonthlyCostUsd` across combined levers, and that caching runs on the post-downgrade model rather than the original model.
- **Zero requests:** Ensures `monthlyRequests: 0` returns `$0` cost and `$0` savings with no `NaN`.
- **Zero output tokens:** Ensures `avgOutputTokens: 0` computes input-only baseline cleanly.
- **Missing pricing / NaN:** Throws `CostEngineValidationError` on invalid numeric inputs.
- **Invalid percentages:** Rejects `repeatedPrefixPct` or `batchEligiblePct` outside `0–100`.
- **Unsupported models:** Rejects unknown or provider-mismatched `modelId`.
- **Multi-line portfolio aggregation:** Verifies `optimizePortfolio` totals and annualized savings (`12×`).

### 2. `tests/ai-intake.test.ts` — AI Intake Validation & Security Guards (8 tests)

- **Valid multi-line extraction:** Confirms `parseAndValidateIntakeJson` accepts provided, inferred, and missing (`null`) fields with provenance metadata.
- **Invalid JSON:** Rejects malformed JSON strings (`INVALID_JSON`).
- **Invalid percentages:** Rejects percentages outside `0–100` (`SCHEMA_VALIDATION_FAILED`).
- **Unknown models:** Rejects hallucinated `modelId` values not present in `MODEL_CATALOG`.
- **Mismatched provider/model:** Rejects valid model IDs paired with the wrong provider.
- **Malformed LLM responses:** Rejects empty `workloads` arrays or missing `fieldSources`.
- **Per-IP rate limiting:** Verifies `checkRateLimit` blocks requests exceeding the window cap.
- **Daily LLM spend ceiling:** Verifies `checkAndReserveDailyBudget` blocks calls once the `$5.00/day` cap is reached.

### 3. `tests/workload-validation.test.ts` — Model Catalogue & Form Schema (4 tests)

- **6-provider coverage:** Confirms all 6 providers exist with `flagship`, `mid-tier`, and `smallest` models.
- **Valid payload:** Accepts valid `workloadFormSchema` input.
- **Provider/model mismatch:** Rejects mismatched `provider` and `modelId`.
- **Out-of-range inputs:** Rejects non-positive token/request counts and invalid percentages.

### 4. `tests/lead-and-report-api.test.ts` — Lead Capture & Public Privacy (3 tests)

- **Lead & report validation:** Validates `saveReportAndLeadSchema` and rejects empty workloads or invalid emails.
- **PII stripping:** Confirms `getPublicReportBySlug` excludes email and company name.
- **Price-alert deduplication:** Confirms `savePriceAlertSubscription` deduplicates active emails.

### 5. `tests/public-report-metadata.test.ts` — Open Graph & Canonical Metadata (2 tests)

- **OG & Twitter card metadata:** Verifies canonical URL, `summary_large_image` Twitter card, `/opengraph-image` URL, and absence of PII.
- **Missing report fallback:** Confirms safe metadata when a slug does not exist.
