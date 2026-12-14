import { describe, expect, it } from "vitest";
import { optimizePortfolio } from "@/lib/cost-engine";
import { saveReportAndLead, getPublicReportBySlug } from "@/lib/database/report-store";
import { buildReportMetadata } from "@/lib/reports/metadata";
import type { WorkloadLine } from "@/types/workload";

const SAMPLE_WORKLOAD: WorkloadLine = {
  id: "wl-meta-1",
  name: "Code review assistant",
  provider: "anthropic",
  modelId: "claude-opus-5-5",
  monthlyRequests: 50_000,
  avgInputTokens: 3000,
  avgOutputTokens: 600,
  taskType: "code_generation",
  qualityRequirement: "good_enough",
  repeatedPrefixPct: 50,
  batchEligiblePct: 20,
  updatedAt: "2026-12-14T00:00:00.000Z",
};

describe("Public report metadata & Open Graph tags", () => {
  it("generates canonical URL, Open Graph, and Twitter card metadata without PII", async () => {
    const summary = optimizePortfolio([SAMPLE_WORKLOAD]);
    const { publicSlug } = await saveReportAndLead([SAMPLE_WORKLOAD], summary, {
      email: "hidden-ceo@privatecorp.com",
      companyName: "PrivateCorp LLC",
      qualifiedForCall: true,
    });

    const report = await getPublicReportBySlug(publicSlug);
    expect(report).not.toBeNull();

    const meta = buildReportMetadata(
      report,
      publicSlug,
      "https://meterline.example.com"
    );

    expect(meta.alternates?.canonical).toBe(
      `https://meterline.example.com/reports/${publicSlug}`
    );
    expect(meta.openGraph?.url).toBe(
      `https://meterline.example.com/reports/${publicSlug}`
    );
    expect(meta.twitter).toMatchObject({
      card: "summary_large_image",
    });

    const serialized = JSON.stringify(meta);
    expect(serialized).not.toContain("hidden-ceo@privatecorp.com");
    expect(serialized).not.toContain("PrivateCorp LLC");
    expect(serialized).toContain("/opengraph-image");
  });

  it("returns safe not-found metadata when report is missing", () => {
    const meta = buildReportMetadata(
      null,
      "missing-slug",
      "https://meterline.example.com"
    );
    expect(meta.title).toBe("Report Not Found");
    expect(meta.alternates?.canonical).toBe(
      "https://meterline.example.com/reports/missing-slug"
    );
  });
});
