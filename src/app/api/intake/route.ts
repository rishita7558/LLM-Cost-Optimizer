import { NextRequest, NextResponse } from "next/server";
import { INTAKE_SYSTEM_PROMPT } from "@/lib/ai/intake-prompt";
import {
  intakeRequestSchema,
  parseAndValidateIntakeJson,
} from "@/lib/ai/intake-schema";
import {
  checkAndReserveDailyBudget,
  recordLlmSpend,
} from "@/lib/security/daily-budget";
import { checkRateLimit } from "@/lib/security/rate-limit";

const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const LLM_TIMEOUT_MS = 12_000;

function resolveIntakeProvider(): {
  name: "groq" | "openai";
  endpoint: string;
  apiKey: string;
  model: string;
  inputPer1M: number;
  outputPer1M: number;
} | null {
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    return {
      name: "groq",
      endpoint: "https://api.groq.com/openai/v1/chat/completions",
      apiKey: groqKey,
      model: process.env.GROQ_MODEL ?? "openai/gpt-oss-120b",
      inputPer1M: 0.15,
      outputPer1M: 0.75,
    };
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    return {
      name: "openai",
      endpoint: "https://api.openai.com/v1/chat/completions",
      apiKey: openaiKey,
      model: "gpt-4o-mini",
      inputPer1M: 0.15,
      outputPer1M: 0.6,
    };
  }

  return null;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid request payload. Please enter your workload manually.",
        code: "INVALID_REQUEST",
      },
      { status: 400 }
    );
  }

  const parsedRequest = intakeRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error:
          parsedRequest.error.issues[0]?.message ??
          "Invalid workload description.",
        code: "VALIDATION_ERROR",
      },
      { status: 400 }
    );
  }

  const clientIp = getClientIp(request);
  const rateLimit = checkRateLimit(
    `intake:${clientIp}`,
    RATE_LIMIT_MAX,
    RATE_LIMIT_WINDOW_MS
  );
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many AI extraction requests from your IP. Please wait a few minutes or continue with manual entry.",
        code: "RATE_LIMITED",
      },
      { status: 429 }
    );
  }

  const budget = await checkAndReserveDailyBudget(0.01);
  if (!budget.allowed) {
    return NextResponse.json(
      {
        error:
          "The daily AI extraction budget has been reached. Your description is preserved—please continue using the manual workload form.",
        code: "DAILY_BUDGET_EXCEEDED",
      },
      { status: 429 }
    );
  }

  const provider = resolveIntakeProvider();
  if (!provider) {
    return NextResponse.json(
      {
        error:
          "AI extraction is currently unavailable (server API key not configured). Please use the manual workload form below.",
        code: "AI_UNAVAILABLE",
      },
      { status: 503 }
    );
  }

  try {
    const response = await fetch(provider.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model: provider.model,
        temperature: 0,
        max_tokens: 1500,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: INTAKE_SYSTEM_PROMPT },
          { role: "user", content: parsedRequest.data.description },
        ],
      }),
      signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error("[intake] upstream error", {
        provider: provider.name,
        status: response.status,
        body: errorText.slice(0, 300),
      });
      return NextResponse.json(
        {
          error:
            "The AI extraction service returned an error. Your description is preserved—please continue with manual entry.",
          code: "UPSTREAM_ERROR",
          provider: provider.name,
          upstreamStatus: response.status,
        },
        { status: 502 }
      );
    }

    const completion = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    if (completion.usage) {
      await recordLlmSpend(
        completion.usage.prompt_tokens ?? 0,
        completion.usage.completion_tokens ?? 0,
        provider.inputPer1M,
        provider.outputPer1M
      );
    }

    const rawContent = completion.choices?.[0]?.message?.content;
    if (!rawContent) {
      return NextResponse.json(
        {
          error:
            "The AI returned an empty response. Please use the manual workload form.",
          code: "EMPTY_RESPONSE",
        },
        { status: 422 }
      );
    }

    const validated = parseAndValidateIntakeJson(rawContent);
    if (!validated.ok) {
      return NextResponse.json(
        {
          error: `${validated.error} Please review or enter your workload manually.`,
          code: validated.code,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      workloads: validated.data.workloads,
      ambiguities: validated.data.ambiguities,
      modelUsed: provider.model,
    });
  } catch (error) {
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");

    return NextResponse.json(
      {
        error: isTimeout
          ? "AI extraction timed out. Your description is preserved—please continue with manual entry."
          : "AI extraction failed unexpectedly. Please use the manual workload form.",
        code: isTimeout ? "TIMEOUT" : "INTERNAL_ERROR",
      },
      { status: isTimeout ? 504 : 500 }
    );
  }
}
