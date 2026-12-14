import { beforeEach, describe, expect, it } from "vitest";
import {
  type IntakeExtractionResponse,
  parseAndValidateIntakeJson,
} from "@/lib/ai/intake-schema";
import {
  checkAndReserveDailyBudget,
  recordLlmSpend,
  resetDailyBudgetForTests,
} from "@/lib/security/daily-budget";
import { checkRateLimit, resetRateLimitsForTests } from "@/lib/security/rate-limit";

const VALID_MULTI_LINE_RESPONSE: IntakeExtractionResponse = {
  workloads: [
    {
      name: "Customer support bot",
      provider: "openai",
      modelId: null,
      monthlyRequests: 40000,
      avgInputTokens: null,
      avgOutputTokens: null,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 60,
      batchEligiblePct: 0,
      fieldSources: {
        name: "provided",
        provider: "inferred",
        modelId: "missing",
        monthlyRequests: "provided",
        avgInputTokens: "missing",
        avgOutputTokens: "missing",
        taskType: "inferred",
        qualityRequirement: "inferred",
        repeatedPrefixPct: "inferred",
        batchEligiblePct: "inferred",
      },
      reasoningNote:
        "GPT-4-class implies OpenAI, but exact model and token counts were not specified.",
    },
    {
      name: "Nightly ticket classification",
      provider: null,
      modelId: null,
      monthlyRequests: 200000,
      avgInputTokens: null,
      avgOutputTokens: null,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPct: null,
      batchEligiblePct: 100,
      fieldSources: {
        name: "inferred",
        provider: "missing",
        modelId: "missing",
        monthlyRequests: "provided",
        avgInputTokens: "missing",
        avgOutputTokens: "missing",
        taskType: "provided",
        qualityRequirement: "inferred",
        repeatedPrefixPct: "missing",
        batchEligiblePct: "inferred",
      },
      reasoningNote: "Nightly schedule implies 100% batch eligibility.",
    },
  ],
  ambiguities: [
    "Specify the exact OpenAI model (e.g. gpt-4.1 or gpt-4.1-mini) for the support bot.",
    "Average input and output token counts are missing for both workloads.",
  ],
};

describe("AI intake JSON parser & validator", () => {
  it("accepts valid multi-line extraction with missing and inferred fields", () => {
    const result = parseAndValidateIntakeJson(
      JSON.stringify(VALID_MULTI_LINE_RESPONSE)
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.workloads).toHaveLength(2);
      expect(result.data.workloads[0]?.modelId).toBeNull();
      expect(result.data.workloads[0]?.fieldSources.modelId).toBe("missing");
      expect(result.data.workloads[1]?.batchEligiblePct).toBe(100);
      expect(result.data.ambiguities).toHaveLength(2);
    }
  });

  it("rejects invalid JSON", () => {
    const result = parseAndValidateIntakeJson("{not valid json");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("INVALID_JSON");
    }
  });

  it("rejects invalid percentages above 100 or below 0", () => {
    const bad = structuredClone(VALID_MULTI_LINE_RESPONSE);
    bad.workloads[0]!.repeatedPrefixPct = 140;

    const result = parseAndValidateIntakeJson(JSON.stringify(bad));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("SCHEMA_VALIDATION_FAILED");
    }
  });

  it("rejects unknown models not in the verified catalogue", () => {
    const bad = structuredClone(VALID_MULTI_LINE_RESPONSE);
    bad.workloads[0]!.modelId = "gpt-99-ultra";

    const result = parseAndValidateIntakeJson(JSON.stringify(bad));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("SCHEMA_VALIDATION_FAILED");
      expect(result.error).toContain("Unknown modelId");
    }
  });

  it("rejects mismatched provider and modelId", () => {
    const bad = structuredClone(VALID_MULTI_LINE_RESPONSE);
    bad.workloads[0]!.provider = "anthropic";
    bad.workloads[0]!.modelId = "gpt-4.1";

    const result = parseAndValidateIntakeJson(JSON.stringify(bad));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("SCHEMA_VALIDATION_FAILED");
    }
  });

  it("rejects malformed LLM responses (empty workloads or missing fieldSources)", () => {
    const emptyWorkloads = parseAndValidateIntakeJson(
      JSON.stringify({ workloads: [], ambiguities: [] })
    );
    expect(emptyWorkloads.ok).toBe(false);

    const missingSources = parseAndValidateIntakeJson(
      JSON.stringify({
        workloads: [{ name: "Bot", provider: "openai" }],
      })
    );
    expect(missingSources.ok).toBe(false);
  });
});

describe("Intake security guards", () => {
  beforeEach(() => {
    resetRateLimitsForTests();
    resetDailyBudgetForTests(0);
  });

  it("enforces per-IP rate limiting", () => {
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit("ip:1.2.3.4", 3, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit("ip:1.2.3.4", 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("enforces the hard daily LLM spend ceiling", async () => {
    resetDailyBudgetForTests(4.995);
    const check = await checkAndReserveDailyBudget(0.01);
    expect(check.allowed).toBe(false);

    resetDailyBudgetForTests(0);
    const cost = await recordLlmSpend(1000, 500);
    expect(cost).toBeGreaterThan(0);
    expect((await checkAndReserveDailyBudget(0.01)).allowed).toBe(true);
  });
});
