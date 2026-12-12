# Architecture — Meterline LLM Cost Optimizer

## System Diagram

```mermaid
flowchart LR
  User["Visitor (Browser)"] -->|"Landing & Analyzer UI"| NextApp["Next.js App Router"]
  User <-->|"Drafts only (no PII)"| LocalStorage["browser localStorage"]
  NextApp -->|"Optional plain-English intake (planned)"| IntakeAPI["/api/intake (Server)"]
  IntakeAPI -->|"Rate limit + $5/day cap"| BudgetTable[("Supabase: llm_usage_budget")]
  IntakeAPI -->|"Structured JSON"| LLM["LLM Provider API"]
  NextApp -->|"Pure TS rules (planned)"| CostEngine["src/lib/cost-engine (Deterministic)"]
  NextApp -->|"Save & Email Report (planned)"| ReportsAPI["/api/reports & /api/leads"]
  ReportsAPI -->|"Persist"| Supabase[("Supabase PostgreSQL")]
  ReportsAPI -->|"Transactional Email"| Resend["Resend API"]
  PublicVisitor["Public Share Link"] -->|"/reports/[slug] + OG Image"| NextApp
```

## Data Flow (Plain-English Intake to Final Report)

1. **Drafting:** Visitors arrive at `/` and navigate to `/dashboard`. They add or edit workload lines, persisted locally in `localStorage` (`meterline:workload-drafts:v1`) and validated with Zod (`src/lib/validation/workload.ts`).
2. **Plain-English Intake (Next Milestone):** Users may optionally paste a natural-language description. A server route parses it into structured JSON, validates against the same Zod schema, and surfaces inferred fields for user review before calculation.
3. **Deterministic Cost Engine (Next Milestone):** Validated workload lines pass through pure TypeScript modules (`src/lib/cost-engine/`) applying levers in strict non-overlapping order: model downgrade → prompt caching → batch pricing → routing → committed capacity.
4. **Lead Capture & Shareable Reports (Final Milestones):** Users can save a report via email (stored in Supabase `reports` and `leads`, emailed via Resend) and share a sanitized `/reports/[slug]` URL with a dynamic Open Graph image.

## Stack Justification

- **Next.js App Router + React + TypeScript (strict):** Unified full-stack framework with server routes for secret-bearing API calls (LLM, Supabase service role, Resend) and built-in dynamic `opengraph-image` support.
- **Tailwind CSS + shadcn-style primitives:** Fast, accessible, responsive UI without prebuilt dashboard templates or heavy runtime CSS-in-JS.
- **Zod:** Single source of truth for form validation, `localStorage` hydration safety, and LLM structured-output validation.
- **Supabase PostgreSQL:** Relational storage for reports, leads, price-alert subscriptions, and daily LLM spend tracking.
- **Vitest:** Fast unit testing for deterministic financial math and schema validation.

## Keeping LLM Cost and Latency Bounded

- Only the optional plain-English intake calls an LLM; cost math and recommendations never invoke an LLM.
- Server-side rate limiting per IP, strict input character limits, and a hard `$5.00/day` cap tracked in `llm_usage_budget` protect the API key.
- If the LLM fails, times out, or hits the daily cap, the UI falls back cleanly to the manual workload form.

## Scaling to 10,000 Reports a Day

- **Cost engine:** Pure CPU-bound math runs in-memory in <1ms per report; scales horizontally on serverless functions.
- **Database:** Index `reports.public_slug`, move `llm_usage_budget` counters to atomic Redis/Upstash increments with async Postgres sync, and enable connection pooling (Supavisor).
- **OG Images & Reports:** Cache immutable `/reports/[slug]` pages and generated OG images at the CDN edge (`Cache-Control: public, max-age=31536000, immutable`).
- **Intake LLM:** Use a fast, low-cost structured-output model with short timeouts and prompt-level caching for the system instructions.
