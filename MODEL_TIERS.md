# Model Quality Tiers

Each model in `src/lib/models/catalog.ts` is assigned to a capability tier (`flagship`, `mid-tier`, or `smallest`) and evaluated per task type. Placements are grounded in official provider model cards and public leaderboards.

## Tier Definitions

| Tier | Intended Use | Quality Bar Mapping |
| :--- | :--- | :--- |
| **Flagship** | Complex multi-step reasoning, nuanced agentic tool use, difficult code synthesis | `must_stay_frontier` |
| **Mid-tier** | Production support chat, RAG/Q&A, structured summarisation, standard coding | `good_enough` |
| **Smallest** | High-volume classification, tagging, extraction, simple routing, short Q&A | `cheapest_that_works` |

## Provider Placements & Sources

| Provider | Flagship | Mid-tier | Smallest | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **OpenAI** | `gpt-4.1` | `gpt-4.1-mini` | `gpt-4o-mini` | [OpenAI Models](https://platform.openai.com/docs/models) |
| **Anthropic** | `claude-opus-5-5` | `claude-sonnet-5-5` | `claude-haiku-5-5` | [Anthropic Models](https://docs.anthropic.com/en/docs/about-claude/models/overview) |
| **Google** | `gemini-2.5-pro` | `gemini-2.5-flash` | `gemini-2.5-flash-lite` | [Gemini Models](https://ai.google.dev/gemini-api/docs/models) |
| **Mistral** | `mistral-large-4` | `mistral-small-4` | `ministral-3-3b` | [Mistral Models](https://docs.mistral.ai/getting-started/models/models_overview/) |
| **DeepSeek** | `deepseek-v4-pro` | `deepseek-flash` | `deepseek-flash-offpeak` | [DeepSeek Pricing & Models](https://api-docs.deepseek.com/quick_start/pricing) |
| **Groq** | `llama-3.3-70b-versatile` | `llama-4-maverick-17b-128e-instruct` | `llama-3.1-8b-instant` | [Groq Supported Models](https://console.groq.com/docs/models) |

## Task-Type Suitability Notes (Judgment Calls)

1. **Classification / Extraction (`classification`):** Smallest-tier models (`gpt-4o-mini`, `claude-haiku-5-5`, `gemini-2.5-flash-lite`, `ministral-3-3b`, `llama-3.1-8b-instant`) reliably match frontier accuracy on structured schema extraction and ticket tagging when given clear instructions.
2. **Chat & RAG/Q&A (`chat`, `rag_qa`):** Mid-tier models (`gpt-4.1-mini`, `gemini-2.5-flash`, `claude-sonnet-5-5`, `deepseek-flash`) provide strong instruction following and grounding at 5–10x lower cost than flagship models.
3. **Code Generation & Agentic (`code_generation`, `agentic`):** Multi-step planning and repository-scale code edits degrade noticeably on 3B–8B models; unless the user selects `cheapest_that_works`, we constrain downgrades to at least `mid-tier` (or `flagship` for `must_stay_frontier`).
4. **DeepSeek Smallest Tier Judgment:** Because DeepSeek retired legacy checkpoints and now offers `deepseek-v4-pro` and `deepseek-flash` with a 50% Peak/Off-Peak split, we model `deepseek-flash-offpeak` as the lowest-cost DeepSeek tier for async/off-peak workloads rather than inventing a non-existent third DeepSeek model.
