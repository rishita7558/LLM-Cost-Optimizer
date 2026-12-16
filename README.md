# Meterline — LLM Cost Optimizer

Meterline is a free, no-login LLM API spend auditor for engineering leads and founders. It turns multi-line production workloads into a deterministic cost breakdown across model downgrades, prompt caching, batch pricing, complexity routing, and committed capacity—then lets teams save and share sanitized reports.

**Deployed URL:** [https://llm-cost-optimizer-wine.vercel.app/](https://llm-cost-optimizer-wine.vercel.app/)
**Demo Video:** [Watch Meterline Demo Video (MP4)](docs/demo-video.mp4)

---

## Quick Start

### Prerequisites

- Node.js 22+
- npm 10+

### Install & Run Locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the landing page or [http://localhost:3000/dashboard](http://localhost:3000/dashboard) for the Workload Analyzer.

### Verification Commands

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### Environment Variables

See `.env.example` for the full list:

- `NEXT_PUBLIC_APP_URL` — Public base URL for shareable reports and Open Graph metadata.
- `GROQ_API_KEY` (recommended free tier, no credit card) or `OPENAI_API_KEY` — Server-side API key for optional plain-English workload parsing.
- `LLM_DAILY_SPEND_CAP_USD` — Hard daily spending cap (default `5.00`).
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` — Supabase PostgreSQL connection.
- `RESEND_API_KEY` / `RESEND_FROM_EMAIL` — Transactional email delivery for saved reports.

### Deploy

Deployable directly to Vercel with the environment variables above configured in Project Settings.

---

## Screenshots & Demo Video

### 1. Landing Page
![Meterline Landing Page](docs/screenshots/01-landing-page.png)

### 2. Plain-English AI Intake & Provenance Review
![AI Intake and Provenance Review](docs/screenshots/02-ai-intake-review.png)

### 3. Deterministic Results Dashboard & Charts
![Results Dashboard](docs/screenshots/03-results-dashboard.png)

### 4. Sequential Calculation Ledger & Top 3 Model Alternatives
![Sequential Calculation Ledger and Top 3 Models](docs/screenshots/04-calculation-ledger-top3.png)

### 5. Public Shareable Report Link & Email Delivery
![Public Shareable Report Link sent via mail](docs/screenshots/05-public-report-email.png)

---

## Decisions (Trade-offs)

1. **Next.js App Router + TypeScript strict mode over a separate SPA + Express API:** Keeps server-side LLM calls, dynamic Open Graph image generation, and Supabase service-role routes in one deployable unit on Vercel.
2. **Deterministic cost engine separated from AI intake:** LLMs are used solely for optional plain-English parsing into editable fields; all financial math stays pure, testable TypeScript.
3. **`localStorage` for workload drafts only:** Preserves multi-line edits across reloads without requiring login, while never storing emails, company names, or API keys in browser storage.
4. **Provider-scoped model catalog with explicit tier labels:** Enforces flagship, mid-tier, and smallest options per provider via Zod `superRefine` so invalid provider/model pairs cannot enter the engine.
5. **No fabricated pricing on Day 1:** Official provider rate cards and benchmark placements are deferred until every source URL is verified in `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
