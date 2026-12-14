import type { Metadata } from "next";
import type { PublicReportData } from "@/lib/database/report-store";

const currencyFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function buildReportMetadata(
  report: PublicReportData | null,
  slug: string,
  baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
): Metadata {
  const normalizedBase = baseUrl.replace(/\/$/, "");
  const canonicalUrl = `${normalizedBase}/reports/${slug}`;

  if (!report) {
    return {
      title: "Report Not Found",
      description: "This Meterline LLM cost optimization report could not be found.",
      alternates: { canonical: canonicalUrl },
    };
  }

  const monthlySavings = currencyFmt.format(
    report.summary.totalMonthlySavingsUsd
  );
  const annualSavings = currencyFmt.format(report.summary.annualSavingsUsd);
  const workloadCount = report.workloads.length;

  const title = `Save ${monthlySavings}/mo (${annualSavings}/yr) — Meterline LLM Audit`;
  const description = `Deterministic LLM spend breakdown across ${workloadCount} workload${workloadCount === 1 ? "" : "s"}: ${currencyFmt.format(report.summary.currentMonthlyCostUsd)}/mo down to ${currencyFmt.format(report.summary.optimizedMonthlyCostUsd)}/mo (${report.summary.savingsPct.toFixed(1)}% savings).`;

  const ogImageUrl = `${canonicalUrl}/opengraph-image`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Meterline",
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `Meterline LLM Cost Report — ${monthlySavings}/mo potential savings`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}
