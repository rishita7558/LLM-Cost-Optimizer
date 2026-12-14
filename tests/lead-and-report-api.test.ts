import { describe, expect, it } from "vitest";
import { optimizePortfolio } from "@/lib/cost-engine";
import {
  getPublicReportBySlug,
  savePriceAlertSubscription,
  saveReportAndLead,
} from "@/lib/database/report-store";
import {
  priceAlertSchema,
  saveReportAndLeadSchema,
} from "@/lib/validation/leads";
import type { WorkloadLine } from "@/types/workload";

const SAMPLE_WORKLOAD: WorkloadLine = {
  id: "wl-e2e-1",
  name: "Support chat bot",
  provider: "openai",
  modelId: "gpt-4.1",
  monthlyRequests: 100_000,
  avgInputTokens: 2000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPct: 60,
  batchEligiblePct: 0,
  updatedAt: "2026-12-14T00:00:00.000Z",
};

describe("Lead capture & report persistence", () => {
  it("validates saveReportAndLeadSchema and rejects empty workloads or invalid emails", () => {
    const valid = saveReportAndLeadSchema.safeParse({
      workloads: [SAMPLE_WORKLOAD],
      email: "cto@example.com",
      companyName: "Acme Corp",
      role: "CTO",
      monthlySpendBand: "$2,500 – $10,000/mo",
    });
    expect(valid.success).toBe(true);

    const badEmail = saveReportAndLeadSchema.safeParse({
      workloads: [SAMPLE_WORKLOAD],
      email: "not-an-email",
    });
    expect(badEmail.success).toBe(false);

    const emptyWorkloads = saveReportAndLeadSchema.safeParse({
      workloads: [],
      email: "cto@example.com",
    });
    expect(emptyWorkloads.success).toBe(false);
  });

  it("saves report and lead separately and strips PII from public report reads", async () => {
    const summary = optimizePortfolio([SAMPLE_WORKLOAD]);
    const { publicSlug } = await saveReportAndLead([SAMPLE_WORKLOAD], summary, {
      email: "private-founder@secretco.io",
      companyName: "SecretCo",
      role: "Founder",
      monthlySpendBand: "$10,000 – $50,000/mo",
      qualifiedForCall: summary.totalMonthlySavingsUsd >= 1000,
    });

    const publicReport = await getPublicReportBySlug(publicSlug);
    expect(publicReport).not.toBeNull();
    expect(publicReport?.publicSlug).toBe(publicSlug);
    expect(publicReport?.summary.currentMonthlyCostUsd).toBeCloseTo(
      summary.currentMonthlyCostUsd,
      6
    );

    const serialized = JSON.stringify(publicReport);
    expect(serialized).not.toContain("private-founder@secretco.io");
    expect(serialized).not.toContain("SecretCo");
  });

  it("validates and deduplicates price alert subscriptions", async () => {
    const parsed = priceAlertSchema.safeParse({
      email: "alerts@example.com",
      stack: [{ provider: "groq", modelId: "llama-3.1-8b-instant" }],
    });
    expect(parsed.success).toBe(true);

    const first = await savePriceAlertSubscription("alerts@example.com", [
      { provider: "groq", modelId: "llama-3.1-8b-instant" },
    ]);
    expect(first.alreadySubscribed).toBe(false);

    const second = await savePriceAlertSubscription("alerts@example.com", [
      { provider: "groq", modelId: "llama-3.1-8b-instant" },
    ]);
    expect(second.alreadySubscribed).toBe(true);
  });
});
