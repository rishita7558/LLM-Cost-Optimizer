import { ImageResponse } from "next/og";
import { getPublicReportBySlug } from "@/lib/database/report-store";

export const runtime = "nodejs";
export const alt = "Meterline LLM Cost Optimization Report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const currencyFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export default async function ReportOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);

  const monthlySavings = report
    ? currencyFmt.format(report.summary.totalMonthlySavingsUsd)
    : "$0";
  const annualSavings = report
    ? currencyFmt.format(report.summary.annualSavingsUsd)
    : "$0";
  const currentSpend = report
    ? currencyFmt.format(report.summary.currentMonthlyCostUsd)
    : "$0";
  const optimizedSpend = report
    ? currencyFmt.format(report.summary.optimizedMonthlyCostUsd)
    : "$0";
  const savingsPct = report ? `${report.summary.savingsPct.toFixed(1)}%` : "0%";
  const workloadCount = report ? report.workloads.length : 0;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#070B14",
          padding: "56px 64px",
          color: "#F8FAFC",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                backgroundColor: "#0F172A",
                border: "2px solid #2DD4BF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#2DD4BF",
                fontWeight: 700,
                fontSize: "20px",
              }}
            >
              M
            </div>
            <span style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              Meterline
            </span>
          </div>

          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: "999px",
              border: "1px solid #1E293B",
              backgroundColor: "#0F172A",
              color: "#2DD4BF",
              fontSize: "18px",
              fontWeight: 600,
            }}
          >
            {`LLM Cost Audit - ${workloadCount} Workload${workloadCount === 1 ? "" : "s"}`}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ fontSize: "22px", color: "#94A3B8" }}>
            Deterministic Spend Optimization Report
          </div>
          <div style={{ display: "flex", gap: "48px", alignItems: "baseline" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "20px", color: "#94A3B8" }}>Monthly Savings</span>
              <span style={{ fontSize: "68px", fontWeight: 700, color: "#2DD4BF" }}>
                {`${monthlySavings}/mo`}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "20px", color: "#94A3B8" }}>Annual Savings</span>
              <span style={{ fontSize: "68px", fontWeight: 700, color: "#34D399" }}>
                {`${annualSavings}/yr`}
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #1E293B",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#CBD5E1",
          }}
        >
          <span>
            {`${currentSpend}/mo -> ${optimizedSpend}/mo (${savingsPct} reduction)`}
          </span>
          <span style={{ color: "#64748B", fontSize: "18px" }}>
            Verified Rate Cards | Zero PII
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
