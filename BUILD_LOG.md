# Build Log — Meterline LLM Cost Optimizer

## Day 1 — 2026-12-12
**Hours worked:** 3
**Shipped today:** Initialized Next.js 15 App Router with TypeScript strict mode, Tailwind CSS v4, shadcn-style UI primitives, Vitest, and GitHub Actions CI. Built the Meterline landing page (`/`), Workload Analyzer dashboard (`/dashboard`), Zod workload validation, `localStorage` draft persistence, and initial Supabase schema (`supabase/schema.sql`).
**Learned:** `next/font/google` requires network access at build time to fetch font metadata, so offline sandboxed builds fail unless run with network access.
**Stuck on:** `npm install` hung silently in the offline sandbox until re-run with network access enabled.
**Tomorrow:** Verify official pricing across all six LLM providers and build the plain-English AI intake pipeline.

## Day 2 — 2026-12-13
**Hours worked:** 3.5
**Shipped today:** Verified official per-1M token pricing, cache rates, and batch discounts across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq (`PRICING_SOURCES.md`, `MODEL_TIERS.md`). Built `INTAKE_SYSTEM_PROMPT`, `parseAndValidateIntakeJson`, `POST /api/intake`, per-IP rate limiting, daily spend cap guard, `NlIntakePanel`, and `IntakeReviewPanel` with `Provided` / `AI-inferred` / `Missing` badges.
**Learned:** DeepSeek retired legacy `deepseek-chat` and `deepseek-reasoner` endpoints in favor of `deepseek-v4-pro` and `deepseek-flash` with a 50% Peak/Off-Peak split and no separate Batch API.
**Stuck on:** TypeScript inferred `modelId: null` as literal `null` in test fixtures until explicitly typed as `IntakeExtractionResponse`.
**Tomorrow:** Implement the deterministic cost optimization engine with a sequential calculation ledger.

## Day 3 — 2026-12-13
**Hours worked:** 3
**Shipped today:** Built the pure-TypeScript deterministic cost engine (`src/lib/cost-engine/`) independent of UI, DB, and LLMs. Implemented baseline math, task/quality tier filtering, provider-specific prompt caching thresholds, batch pricing, configurable intelligent routing, assumed 20% committed capacity, top-3 model comparisons, and 14 Vitest tests (`TESTS.md`).
**Learned:** Sequential waterfall ordering is critical: when `must_stay_frontier` switched `mistral-large-4` to Groq's `llama-3.3-70b-versatile` (cheaper flagship), prompt caching had to be skipped because Groq does not support caching.
**Stuck on:** Test #4 initially failed because I assumed `mistral-large-4` was the cheapest flagship model; switching the test case to a 150k-token context window properly filtered out 128k models and selected `gemini-2.5-pro`.
**Tomorrow:** Build the Recharts results dashboard, Supabase persistence, and Resend email capture.

## Day 4 — 2026-12-14
**Hours worked:** 3.5
**Shipped today:** Built `ResultsDashboard`, Recharts visualizations (`OptimizationCharts`), expandable `WorkloadBreakdownList` with calculation ledgers and top-3 model tables, `BusinessThresholdBanner` (`>$1,000/mo` Meterline CTA and `<$50/mo` lean-stack price alerts), `LeadCaptureCard`, `POST /api/reports`, `POST /api/price-alerts`, Resend integration, and `/reports/[slug]`.
**Learned:** Recomputing `optimizePortfolio` deterministically on the server inside `POST /api/reports` ensures clients cannot spoof savings figures before persistence or email delivery.
**Stuck on:** Ensuring local development works smoothly without Supabase/Resend keys while keeping production persistence strict; solved with an explicit `getSupabaseAdmin()` fallback.
**Tomorrow:** Add dynamic Open Graph images, upgrade the daily LLM budget to durable Supabase storage, and complete entrepreneurial docs.

## Day 5 — 2026-12-14
**Hours worked:** 3
**Shipped today:** Added dynamic `opengraph-image.tsx` and canonical/Twitter/OG metadata for `/reports/[slug]`, upgraded `daily-budget.ts` to async Supabase `llm_usage_budget` tracking for cross-instance serverless safety, completed a security audit, and wrote `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`, and the `CUSTOMER_CONVERSATIONS.md` template.
**Learned:** In-memory rate/budget state is insufficient on serverless platforms like Vercel; durable Postgres tracking (`llm_usage_budget`) is required to enforce the `$5/day` ceiling reliably.
**Stuck on:** Balancing concise word-count limits (`300–700` words) in `GTM.md` and `UNIT_ECONOMICS.md` while still showing concrete funnel math.
**Tomorrow:** Complete `BUILD_LOG.md`, `RETRO.md`, final QA checks, and prepare for Vercel deployment and real customer interviews.

## Day 6 — 2026-12-15
**Hours worked:** 1.5
**Shipped today:** Completed `BUILD_LOG.md`, `RETRO.md`, updated `README.md` checklist, verified all 13 required root files, ran full lint/typecheck/test/build verification, and produced the final submission audit.
**Learned:** Separating automated code verification from manual deployment/interview tasks keeps the submission honest and avoids fabricated metrics.
**Stuck on:** Production Vercel deployment, Lighthouse mobile audit on the live URL, demo video/screenshots, and 3 real customer interviews require live credentials and human execution outside the local workspace.
**Tomorrow:** Push final commits to GitHub, deploy to Vercel with production env vars, run Lighthouse on the live URL, record demo + screenshots, and add real interview notes to `CUSTOMER_CONVERSATIONS.md`.
