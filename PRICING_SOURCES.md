# Pricing Sources

Every model price in `src/lib/models/catalog.ts` is sourced from official provider pricing documentation and verified as of **2026-12-13**. All prices are in **USD per 1 million tokens**.

## OpenAI

- `gpt-4.1`: input $2.00 / output $8.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-13
- `gpt-4.1-mini`: input $0.40 / output $1.60 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-13
- `gpt-4o-mini`: input $0.15 / output $0.60 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-13
- Prompt caching (read): `gpt-4.1` $0.50 / `gpt-4.1-mini` $0.10 / `gpt-4o-mini` $0.075 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-13
- Batch API: 50% discount on standard input/output rates (24h turnaround) — https://openai.com/api/pricing/ — checked 2026-12-13

## Anthropic

- `claude-opus-5-5`: input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-13
- `claude-sonnet-5-5`: input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-13
- `claude-haiku-5-5`: input $0.10 / output $0.50 per 1M tokens (prompts <= 100k) — https://www.anthropic.com/pricing — checked 2026-12-13
- Prompt caching (5-min TTL write / read per 1M tokens): Opus $5.00 / $0.20, Sonnet $2.50 / $0.10, Haiku $0.125 / $0.01 — https://www.anthropic.com/pricing — checked 2026-12-13
- Message Batches API: 50% discount on input and output rates — https://www.anthropic.com/pricing — checked 2026-12-13

## Google Gemini

- `gemini-2.5-pro`: input $1.25 / output $10.00 per 1M tokens (prompts <= 200k) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-13
- `gemini-2.5-flash`: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-13
- `gemini-2.5-flash-lite`: input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-13
- Context caching (read): up to 90% discount ($0.125 / $0.03 / $0.01 per 1M tokens respectively) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-13
- Batch API: 50% discount on standard input and output rates — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-13

## Mistral

- `mistral-large-4`: input $0.70 / output $2.10 per 1M tokens (cached input $0.07) — https://mistral.ai/pricing/ — checked 2026-12-13
- `mistral-small-4`: input $0.15 / output $0.60 per 1M tokens (no prompt caching) — https://mistral.ai/pricing/ — checked 2026-12-13
- `ministral-3-3b`: input $0.10 / output $0.10 per 1M tokens (no prompt caching) — https://mistral.ai/pricing/ — checked 2026-12-13
- Batch API: 50% discount on standard synchronous rates — https://mistral.ai/pricing/ — checked 2026-12-13

## DeepSeek

- `deepseek-v4-pro` (Peak): input $1.32 / output $3.96 per 1M tokens (cache hit $0.044; Off-Peak 50% lower) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-13
- `deepseek-flash` (Peak): input $0.30 / output $1.20 per 1M tokens (cache hit $0.006) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-13
- `deepseek-flash-offpeak`: input $0.15 / output $0.60 per 1M tokens (cache hit $0.003; off-peak UTC hours & weekends) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-13
- Batch API: Not offered as a separate endpoint; off-peak scheduling serves as DeepSeek's 50% async discount.

## Groq (Hosted Open-Weight)

- `llama-3.3-70b-versatile`: input $0.59 / output $0.79 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-13
- `llama-4-maverick-17b-128e-instruct`: input $0.20 / output $0.60 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-13
- `llama-3.1-8b-instant`: input $0.05 / output $0.08 per 1M tokens — https://groq.com/pricing/ — checked 2026-12-13
- Prompt caching: Not supported on Groq.
- Batch API: 50% discount on standard on-demand rates — https://groq.com/pricing/ — checked 2026-12-13
