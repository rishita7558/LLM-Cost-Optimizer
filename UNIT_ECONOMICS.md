# Unit Economics — Meterline LLM Cost Optimizer

*All figures below are **planning assumptions** for a fictional B2B infrastructure product unless explicitly noted as verified.*

## Customer Value & Contract Assumptions

- **Target customer baseline LLM spend:** `$6,000/month` (`$72,000/year`) across OpenAI and Anthropic.
- **Meterline value proposition:** Committed-use API capacity + automated routing cuts the customer's gross bill by ~35% (to `$3,900/month`), while Meterline captures a **15% infrastructure margin** on routed/committed spend via wholesale volume commits.
- **Assumed Monthly Contract Value (Meterline gross revenue):** `$3,900/mo` pass-through spend or `$585/month` net platform/margin revenue (`$7,020/year` net ARR per customer).
- **Assumed Gross Margin on net platform revenue:** **75%** (after gateway compute, telemetry, and support) → **`$5,265/year` gross profit per customer**.
- **Assumed Average Customer Lifespan:** **24 months** → **LTV = `$10,530` gross profit**.

## Customer Acquisition Cost (CAC) by GTM Channel

| Channel | Monthly Effort / Cost | Expected Customers / Mo | Assumed CAC |
| :--- | :--- | :--- | :--- |
| **Show HN & Technical Blog** | 20 hrs founder time (`~$1,500` opportunity cost) | 3 customers | **`$500`** |
| **Community Audits (Discord/Slack)** | 15 hrs/mo (`~$1,125`) | 2 customers | **`$563`** |
| **Shareable Report Loop (`/reports/[slug]`)** | `$0` marginal cost | 2 customers | **`~$50`** |
| **Blended Organic CAC** | — | 7 customers | **`~$380`** |

Even with `$380` blended CAC and `$10,530` LTV, **LTV:CAC = 27.7:1** and **CAC payback < 1 month**.

## Conversion Funnel Math (Report → Call → Customer)

To acquire **1 paying customer**:
- **Report → Qualified Call (`>$1,000/mo` savings):** **15%** of saved reports book a call.
- **Call → Paying Customer:** **25%** close rate.
- **Combined Report-to-Customer conversion:** `0.15 × 0.25 = 3.75%` (~**27 saved reports per customer**).
- At `$5,265/yr` gross profit per customer, each saved report has an expected first-year gross value of `$5,265 × 0.0375 = $197.44` — far exceeding the `<$0.01` LLM intake + Resend email cost per report.

## Path to $1M ARR in 18 Months

- **Target:** `$1,000,000` net ARR at `$7,020/year` per customer = **143 active paying customers** by Month 18 (net of ~2% monthly churn, requiring ~175 gross wins, or **~10 new customers/month**).
- **What must be true:**
  1. **~270 saved reports/month** at `3.75%` report-to-customer conversion (or `5.0%` conversion at `200` saved reports/month).
  2. **Shareable `/reports/[slug]` loop** generates a viral coefficient `k >= 0.25` as engineers forward links in Slack and PRs.
  3. **Average customer spend stays >= `$3,900/mo`** (or expands via net dollar retention `>= 110%` as customers add new AI features).
