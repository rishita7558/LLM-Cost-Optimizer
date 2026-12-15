# Retrospective — Meterline LLM Cost Optimizer

## 1. Hardest Bug and Debugging Process

The hardest bug surfaced while writing test #4 in `tests/cost-engine.test.ts` for prompt caching. I constructed a `must_stay_frontier` workload on `mistral-large-4` with a 60% repeated prefix (`1,200` tokens, above Mistral's `1,024`-token minimum) and expected `prompt_caching` to report `applied: true`. Instead, the assertion failed with `applied: false` and `$0` caching savings.

I initially suspected an off-by-one bug in `PROVIDER_MIN_CACHE_TOKENS` or the prefix token calculation. Tracing `optimizeWorkload` step by step revealed the real cause: Step 1 (model tier right-sizing) evaluated all `flagship` models and found that Groq's `llama-3.3-70b-versatile` (`$0.59/$0.79` per 1M) was cheaper than `mistral-large-4` (`$0.70/$2.10` per 1M). Because Step 2 runs on the *post-downgrade* model to prevent double-counting, and Groq does not support prompt caching, caching was rightly skipped. The fix was testing prompt caching with a `150,000`-token input prompt, which exceeds `128k`-context models and selects `gemini-2.5-pro` (`1M` context, `90%` cache read discount).

## 2. Decision Reversed During the Week

On Day 2, I implemented the `$5.00/day` LLM intake spend ceiling in `src/lib/security/daily-budget.ts` using a synchronous in-memory `globalThis.__meterlineDailyBudget` object. It was fast, zero-dependency, and easy to unit-test.

On Day 5, I reversed this decision and rewrote `daily-budget.ts` to be asynchronous, reading and upserting daily totals in Supabase's `llm_usage_budget` table whenever `SUPABASE_SERVICE_ROLE_KEY` is configured (keeping in-memory state only as a local-dev fallback). On Vercel serverless functions, cold starts and concurrent instances do not share process memory, meaning an attacker could bypass an in-memory `$5/day` cap simply by hitting multiple warm lambdas. Moving the source of truth to Postgres guarantees cross-instance enforcement.

## 3. Intake Prompt Evolution

The earliest version of the intake prompt asked the LLM to return `WorkloadFormInput[]` directly. When tested against the assignment's example (*"We operate a customer support bot using GPT-4-class models. We process around 40,000 conversations monthly with a long shared system prompt."*), the LLM hallucinated `avgInputTokens: 1500`, `avgOutputTokens: 300`, and `modelId: "gpt-4o"` without indicating that none of those numbers were in the user's text.

I fixed this in three steps: (1) made all extracted fields nullable so genuinely unknown values stay `null`; (2) added a required `fieldSources` object (`"provided" | "inferred" | "missing"`) and `ambiguities[]` array; and (3) injected the exact `MODEL_CATALOG` IDs into `INTAKE_SYSTEM_PROMPT` paired with a Zod `superRefine` check that rejects any unknown or provider-mismatched `modelId`.

## 4. AI Coding Tools Used

I used Antigravity (Gemini-powered coding assistant) for scaffolding Next.js App Router boilerplate, Tailwind/Recharts UI components, Zod schemas, and initial test suites. I trusted it for repetitive TypeScript plumbing and layout structure, but never trusted it to invent model pricing, benchmark placements, or financial math without verification.

Every rate in `PRICING_SOURCES.md` was checked against official provider pages, and the cost engine was isolated in pure TypeScript with a strict ledger invariant (`baseline - sum(savings) === optimized`). One concrete mistake I caught was in `tests/ai-intake.test.ts`, where the generated fixture typed `modelId: null` as literal `null` instead of `string | null`, failing `tsc --noEmit` until explicitly typed as `IntakeExtractionResponse`.

## 5. Self-Rating (1–10)

- **Discipline (8/10):** Work was split cleanly across milestones with consistent `typecheck`, `test`, `lint`, and `build` gates, though Day 6 deployment and live interviews remain to be executed by hand.
- **Code Quality (9/10):** Strict TypeScript, pure deterministic cost-engine modules, Zod validation at every boundary, and zero ESLint warnings.
- **Design Sense (8/10):** Restrained dark B2B SaaS palette, clear `Provided` / `AI-inferred` / `Missing` provenance badges, and zero-based Recharts axes.
- **Problem-Solving (9/10):** Sequential waterfall ledger cleanly eliminates double-counting and handles provider-specific caching/batch quirks accurately.
- **Product Thinking (8/10):** No-login flow, honest `<$50/mo` lean-stack messaging, PII-stripped shareable reports, and concrete unit economics math.
