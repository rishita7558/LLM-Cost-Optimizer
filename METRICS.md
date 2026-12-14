# Product Metrics — Meterline LLM Cost Optimizer

Meterline is an episodic lead-generation and diagnostic tool that engineering teams use a few times a year—not a daily habit app. Daily Active Users (DAU) is the wrong metric.

## North Star Metric

- **Qualified Savings Reports Saved per Week (`QSR/wk`):** Number of saved reports where the deterministic engine identifies `>= $1,000/month` in potential savings and the user submits an email.
- **Why:** It measures both **real user value** (the visitor completed a multi-line audit and trusted the output enough to save it) and **commercial pipeline quality** (high-spend teams who match Meterline's ideal customer profile).

## Three Input Metrics That Drive It

1. **Analyzer Completion Rate:** `%` of `/dashboard` visitors who add/confirm at least one valid workload and view the Results Dashboard.
2. **Post-Results Lead Capture Rate:** `%` of users viewing results who submit their email to save/receive the report.
3. **Shareable Link Amplification (`k`):** Average number of unique external visits per generated `/reports/[slug]` URL (measures Slack/PR sharing).

## What We Would Instrument First

1. `workload_configured` (count of lines, whether AI intake or manual form was used—never logging raw prompt text or PII).
2. `results_viewed` (total monthly spend band, total monthly savings band, whether `>$1,000/mo` or `<$50/mo` threshold triggered).
3. `report_saved` and `public_report_viewed` (server-side events tied to `public_slug`, measuring funnel conversion and viral sharing).

## Threshold That Would Change Direction

If **Analyzer Completion Rate < 15%** or **Post-Results Lead Capture Rate < 5%** across 200+ visitors:
- **Diagnosis:** Visitors either find token estimation too high-friction or don't trust the savings math enough to leave an email.
- **Action:** Prioritize OpenAI/Anthropic usage CSV import (eliminating manual token guessing) and surface line-by-line official pricing links directly in the headline summary.
