import { describe, expect, it } from "vitest";
import {
  getModelsByProvider,
  MODEL_CATALOG,
  PROVIDERS,
} from "@/lib/models/catalog";
import { workloadFormSchema } from "@/lib/validation/workload";

describe("Model catalog", () => {
  it("supports all six required providers with flagship, mid-tier, and smallest models", () => {
    expect(PROVIDERS).toHaveLength(6);

    for (const provider of PROVIDERS) {
      const models = getModelsByProvider(provider.id);
      const tiers = new Set(models.map((m) => m.tier));
      expect(tiers.has("flagship")).toBe(true);
      expect(tiers.has("mid-tier")).toBe(true);
      expect(tiers.has("smallest")).toBe(true);
    }

    expect(MODEL_CATALOG.length).toBeGreaterThanOrEqual(18);
  });
});

describe("Workload form validation", () => {
  it("accepts a valid workload payload", () => {
    const result = workloadFormSchema.safeParse({
      name: "Support chat assistant",
      provider: "openai",
      modelId: "gpt-4.1-mini",
      monthlyRequests: 40000,
      avgInputTokens: 1500,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 50,
      batchEligiblePct: 0,
    });

    expect(result.success).toBe(true);
  });

  it("rejects a model that does not belong to the selected provider", () => {
    const result = workloadFormSchema.safeParse({
      name: "Mismatched model",
      provider: "anthropic",
      modelId: "gpt-4o",
      monthlyRequests: 1000,
      avgInputTokens: 500,
      avgOutputTokens: 100,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 0,
      batchEligiblePct: 0,
    });

    expect(result.success).toBe(false);
  });

  it("rejects out-of-range percentages and non-positive token counts", () => {
    const result = workloadFormSchema.safeParse({
      name: "Invalid metrics",
      provider: "google",
      modelId: "gemini-2.5-flash",
      monthlyRequests: 0,
      avgInputTokens: -10,
      avgOutputTokens: 100,
      taskType: "classification",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPct: 120,
      batchEligiblePct: -5,
    });

    expect(result.success).toBe(false);
  });
});
