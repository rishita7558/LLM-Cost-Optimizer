# Retrospective — Meterline LLM Cost Optimizer

## 1. Hardest Bug and Debugging Process

The hardest bug surfaced while writing test #4 in `tests/cost-engine.test.ts` for prompt caching. I constructed a `must_stay_frontier` workload on `mistral-large-4` with a 60% repeated prefix (`1,200` tokens, above Mistral's `1,024`-token minimum) and expected `prompt_caching` to report `applied: true`. Instead, the assertion failed with `applied: false` and `$0` caching savings.

I initially suspected an off-by-one bug in `PROVIDER_MIN_CACHE_TOKENS` or the prefix token calculation. Tracing `optimizeWorkload` step by step revealed the real cause: Step 1 (model tier right-sizing) evaluated all `flagship` models and found that Groq's `llama-3.3-70b-versatile` (`$0.59/$0.79` per 1M) was cheaper than `mistral-large-4` (`$0.70/$2.10` per 1M). Because Step 2 runs on the *post-downgrade* model to prevent double-counting, and Groq does not support prompt caching, caching was rightly skipped. Later during live Vercel testing, we also hit two real production bugs: Satori's `ImageResponse` threw a `500` on `/reports/[slug]/opengraph-image` because multi-child `<div>` elements lacked explicit `display: "flex"`, and Groq returned `404` because `llama-3.3-70b-versatile` had been retired on their free tier in favor of `openai/gpt-oss-120b`. Adding `upstreamStatus` diagnostics and testing locally with `next start` resolved both quickly.

## 2. Decision Reversed During the Week

On Day 2, I implemented the `$5.00/day` LLM intake spend ceiling in `src/lib/security/daily-budget.ts` using a synchronous in-memory `globalThis.__meterlineDailyBudget` object. It was fast, zero-dependency, and easy to unit-test without external credentials.

On Day 5, I reversed this decision and rewrote `daily-budget.ts` to be asynchronous, reading and upserting daily totals in Supabase's `llm_usage_budget` table whenever `SUPABASE_SERVICE_ROLE_KEY` is configured (keeping in-memory state only as a local-dev fallback). On Vercel serverless functions, cold starts and concurrent instances do not share process memory, meaning a visitor could bypass an in-memory `$5/day` cap simply by hitting multiple warm lambdas. Moving the source of truth to Postgres guarantees cross-instance enforcement and gives us an auditable daily request and token ledger. Similarly, I switched the default intake LLM provider from paid OpenAI (`gpt-4o-mini`) to Groq's free-tier `openai/gpt-oss-120b` (`GROQ_API_KEY`) with `OPENAI_API_KEY` kept as an optional fallback, allowing the live deployment to run at zero API cost while keeping the `$5/day` budget guard intact.

## 3. Intake Prompt Evolution

The earliest version of the intake prompt asked the LLM to return `WorkloadFormInput[]` directly. When tested against the assignment's example (*"We operate a customer support bot using GPT-4-class models. We process around 40,000 conversations monthly with a long shared system prompt. We also classify 200,000 support tickets every night."*), the LLM hallucinated `avgInputTokens: 1500`, `avgOutputTokens: 300`, and `modelId: "gpt-4o"` without indicating that none of those numbers appeared in the user's text.

I fixed this in three iterations. First, I made all extracted numeric, provider, and model fields nullable so genuinely unknown values stay `null`. Second, I added a required `fieldSources` object (`"provided" | "inferred" | "missing"`) and an `ambiguities[]` array so the review UI visually distinguishes user facts from AI guesses. Third, I injected the exact `MODEL_CATALOG` IDs into `INTAKE_SYSTEM_PROMPT` paired with a Zod `superRefine` check that rejects any unknown or provider-mismatched `modelId`. On the live `openai/gpt-oss-120b` endpoint, the example prompt now returns `modelId: null` (`missing`), `avgInputTokens: null` (`missing`), and `repeatedPrefixPct: 60` (`inferred`) without inventing numbers.

## 4. AI Coding Tools Used

I used Antigravity (Gemini-powered coding assistant) for scaffolding Next.js App Router boilerplate, Tailwind/Recharts UI components, Zod schemas, and initial unit test suites. I trusted it for repetitive TypeScript plumbing, component wiring, and layout structure, but never trusted it to invent model pricing, benchmark placements, or financial math without verification.

Every rate in `PRICING_SOURCES.md` was verified against official provider documentation, and the cost engine was isolated in pure TypeScript (`src/lib/cost-engine/`) with a strict ledger invariant (`baseline - sum(savings) === optimized`). I also never let AI fabricate customer interviews, keeping `CUSTOMER_CONVERSATIONS.md` strictly as a placeholder template for real conversations. I caught multiple concrete issues in generated code and assumptions: in `tests/ai-intake.test.ts`, the generated fixture typed `modelId: null` as literal `null` instead of `string | null`, failing `tsc --noEmit` until explicitly typed as `IntakeExtractionResponse`; and in `src/app/reports/[slug]/opengraph-image.tsx`, the generated JSX omitted `display: "flex"` on a multi-expression badge container, which caused Satori to throw a `500` error on Vercel until caught by testing `next start` locally.

## 5. Self-Rating (1–10)

- **Discipline (8/10):** Work was executed milestone by milestone with consistent `typecheck`, `test`, `lint`, and `build` gates across five distinct calendar days, though live customer interviews and final media capture remained manual steps at the end.
- **Code Quality (9/10):** Strict TypeScript (`noUncheckedIndexedAccess`), pure deterministic cost-engine modules, Zod validation at every API boundary, and zero ESLint warnings across 31 passing tests in five test files.
- **Design Sense (8/10):** Restrained dark B2B SaaS palette, clear `Provided` / `AI-inferred` / `Missing` provenance badges, and zero-based Recharts axes that never exaggerate small savings.
- **Problem-Solving (9/10):** Sequential waterfall ledger cleanly eliminates double-counting, and live Vercel debugging resolved both the Satori OG flex bug and Groq's model retirement cleanly.
- **Product Thinking (8/10):** No-login flow, honest `<$50/mo` lean-stack messaging, PII-stripped shareable reports with dynamic OG previews, and grounded unit economics math tailored directly to Meterline's committed-capacity and routing gateway business model.
