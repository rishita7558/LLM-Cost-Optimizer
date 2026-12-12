import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  DatabaseZap,
  GitBranch,
  Layers,
  Lock,
  Scale,
  Timer,
} from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/brand/site-chrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Describe your workloads",
    description:
      "Add each production endpoint—support chat, nightly ticket tagging, code review, or RAG—with your current model, volume, and token profile.",
  },
  {
    step: "02",
    title: "Deterministic cost & lever audit",
    description:
      "Our rules engine evaluates model tier fit, prompt caching, 24-hour batch eligibility, and intelligent routing in strict non-overlapping order.",
  },
  {
    step: "03",
    title: "Inspect trade-offs & share",
    description:
      "Review top-three model alternatives backed by published rate cards and quality benchmarks, then share a sanitized report URL with your team.",
  },
];

const OPTIMIZATION_LEVERS = [
  {
    icon: Scale,
    title: "Right-sized model tiers",
    description:
      "Match each task type and quality bar to flagship, mid-tier, or smallest models across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Groq.",
  },
  {
    icon: DatabaseZap,
    title: "Prompt prefix caching",
    description:
      "Quantify exact savings on repeated system prompts and shared context using each provider's published cache-read and cache-write rates.",
  },
  {
    icon: Timer,
    title: "24-hour batch pricing",
    description:
      "Identify async workloads—nightly summaries, bulk classification, evals—that qualify for asynchronous batch discounts without UX impact.",
  },
  {
    icon: GitBranch,
    title: "Complexity-based routing",
    description:
      "Estimate the impact of routing straightforward requests to a small model while reserving frontier capacity for hard edge cases.",
  },
];

const WHY_TEAMS_OVERPAY = [
  {
    title: "Frontier-by-default architecture",
    detail:
      "Teams ship on a single flagship model at launch and never revisit it—even when 60–80% of traffic is classification, extraction, or short-context Q&A.",
  },
  {
    title: "Uncached system prompts",
    detail:
      "Multi-kilobyte system instructions and few-shot examples are re-billed at full input rates on every request instead of leveraging prefix caching.",
  },
  {
    title: "Synchronous billing for async jobs",
    detail:
      "Nightly digests, enrichment pipelines, and backfills run on real-time endpoints when they can wait up to 24 hours at batch rates.",
  },
];

const FAQ_ITEMS = [
  {
    question: "Is my data stored?",
    answer:
      "Draft workloads stay in your browser's localStorage while you edit. Nothing is saved to our database unless you explicitly choose to save and share a report. Public report URLs strip email addresses and company names.",
  },
  {
    question: "How accurate is this?",
    answer:
      "All cost math is deterministic and traced directly to published provider pricing pages and documented quality-tier benchmarks. Savings are estimates based on the token averages, prefix percentages, and batch ratios you provide.",
  },
  {
    question: "Does an LLM calculate my savings?",
    answer:
      "No. An LLM is only used as an optional helper to parse plain-English workload descriptions into editable form fields. Every dollar figure and model recommendation is computed by deterministic TypeScript rules.",
  },
  {
    question: "Do I need an account or API key to try it?",
    answer:
      "No login and no API key are required. You can configure multiple workloads, inspect your breakdown, and review recommendations before ever entering an email address.",
  },
  {
    question: "What providers and models are supported?",
    answer:
      "Meterline covers flagship, mid-tier, and smallest models across six providers: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and hosted open-weight models on Groq.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-800/80 py-20 sm:py-28">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-40 -z-10 mx-auto h-96 max-w-4xl rounded-full bg-teal-500/10 blur-3xl"
          />
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl space-y-6">
              <Badge variant="default" className="gap-1.5 px-3 py-1 text-xs">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                Deterministic LLM Spend Audit
              </Badge>

              <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
                Cut your LLM API bill without sacrificing quality.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Audit every model, prompt prefix, and async job across six major
                providers. Get a transparent, source-backed cost breakdown in
                minutes—no login required.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link href="/dashboard">
                  <Button size="lg" className="gap-2">
                    Analyze my LLM costs
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <a href="#how-it-works">
                  <Button variant="outline" size="lg">
                    See how it works
                  </Button>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-teal-400"
                    aria-hidden="true"
                  />
                  6 providers, 18 models
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-teal-400"
                    aria-hidden="true"
                  />
                  100% deterministic math
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock
                    className="h-3.5 w-3.5 text-teal-400"
                    aria-hidden="true"
                  />
                  No API keys or signup needed
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-b border-slate-800/80 py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                How it works
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                From raw workload to defensible savings plan
              </h2>
              <p className="text-sm text-slate-400 sm:text-base">
                Built for engineers and founders who want numbers they can
                verify, not black-box estimates.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <Card key={item.step} className="bg-slate-900/50">
                  <CardHeader>
                    <span className="font-mono text-xs font-semibold text-teal-400">
                      STEP {item.step}
                    </span>
                    <CardTitle className="pt-1 text-base">
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Feature Explanations */}
        <section id="features" className="border-b border-slate-800/80 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                Optimization levers
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Every lever modeled without double-counting
              </h2>
              <p className="text-sm text-slate-400 sm:text-base">
                Levers compound in a strict sequence—model tier first, then
                caching, batching, routing, and committed capacity—so savings
                never overlap.
              </p>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {OPTIMIZATION_LEVERS.map((lever) => {
                const Icon = lever.icon;
                return (
                  <Card key={lever.title} className="bg-slate-900/50">
                    <CardHeader className="flex flex-row items-start gap-4 space-y-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-teal-500/20 bg-teal-500/10 text-teal-400">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1.5">
                        <CardTitle className="text-base">
                          {lever.title}
                        </CardTitle>
                        <p className="text-sm leading-relaxed text-slate-400">
                          {lever.description}
                        </p>
                      </div>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Benefits of Model Optimization */}
        <section className="border-b border-slate-800/80 bg-slate-950/50 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
              <div className="space-y-4 lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                  Why teams overpay
                </p>
                <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Most LLM bills grow silently from launch-day defaults.
                </h2>
                <p className="text-sm leading-relaxed text-slate-400 sm:text-base">
                  Meterline isolates where your architecture leaves money on the
                  table—and tells you honestly when your stack is already lean.
                </p>
                <div className="pt-2">
                  <Link href="/dashboard">
                    <Button variant="secondary" className="gap-2">
                      <Layers className="h-4 w-4 text-teal-400" aria-hidden="true" />
                      Configure your workloads
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="space-y-4 lg:col-span-7">
                {WHY_TEAMS_OVERPAY.map((item) => (
                  <Card key={item.title} className="bg-slate-900/60">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-slate-400">
                        {item.detail}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="space-y-2 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                FAQ
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Questions engineers ask first
              </h2>
            </div>

            <div className="mt-10 space-y-4">
              {FAQ_ITEMS.map((item) => (
                <Card key={item.question} className="bg-slate-900/50">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{item.question}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-slate-400">
                      {item.answer}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-xl border border-teal-500/20 bg-teal-500/5 p-6 sm:flex-row">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Ready to audit your LLM spend?
                </h3>
                <p className="text-sm text-slate-400">
                  Add your workloads in under two minutes. Drafts save locally.
                </p>
              </div>
              <Link href="/dashboard">
                <Button className="gap-2">
                  Analyze my LLM costs
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
