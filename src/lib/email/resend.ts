import { Resend } from "resend";
import type { PortfolioCostSummary } from "@/lib/cost-engine";

const currencyFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

export interface SendReportEmailResult {
  sent: boolean;
  warning?: string;
}

export async function sendReportEmail(params: {
  toEmail: string;
  publicUrl: string;
  summary: PortfolioCostSummary;
}): Promise<SendReportEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      sent: false,
      warning:
        "Report saved, but email delivery is not configured on this server (missing RESEND_API_KEY). You can copy your report link directly.",
    };
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL ?? "Meterline <reports@meterline.example.com>";
  const resend = new Resend(apiKey);

  const currentSpend = currencyFmt.format(params.summary.currentMonthlyCostUsd);
  const optimizedSpend = currencyFmt.format(
    params.summary.optimizedMonthlyCostUsd
  );
  const monthlySavings = currencyFmt.format(
    params.summary.totalMonthlySavingsUsd
  );
  const annualSavings = currencyFmt.format(params.summary.annualSavingsUsd);

  const html = `
    <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto; padding: 24px;">
      <h2 style="margin: 0 0 8px; color: #0f172a;">Your Meterline LLM Cost Report</h2>
      <p style="margin: 0 0 20px; color: #475569; font-size: 14px; line-height: 1.5;">
        Here is your deterministic spend breakdown across ${params.summary.workloads.length} workload(s).
        This report was computed using published provider rate cards and sequential, non-overlapping optimization levers.
      </p>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-bottom: 20px;">
        <p style="margin: 0 0 6px; font-size: 13px; color: #64748b;">Current monthly spend: <strong style="color: #0f172a;">${currentSpend}</strong></p>
        <p style="margin: 0 0 6px; font-size: 13px; color: #64748b;">Optimized monthly spend: <strong style="color: #0d9488;">${optimizedSpend}</strong></p>
        <p style="margin: 0 0 6px; font-size: 13px; color: #64748b;">Estimated monthly savings: <strong style="color: #0f172a;">${monthlySavings} (${params.summary.savingsPct.toFixed(1)}%)</strong></p>
        <p style="margin: 0; font-size: 13px; color: #64748b;">Estimated annual savings: <strong style="color: #0f172a;">${annualSavings}</strong></p>
      </div>

      <p style="margin: 0 0 20px;">
        <a href="${params.publicUrl}" style="display: inline-block; background: #0d9488; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 10px 18px; border-radius: 8px;">
          Open Shareable Report
        </a>
      </p>

      <p style="margin: 0; color: #64748b; font-size: 12px; line-height: 1.5;">
        Note: The public report link strips your email address and company name so you can share it safely with your team.
        Committed capacity (20% off remaining spend) is an assignment assumption, not a binding contract quote.
      </p>
    </div>
  `;

  const text = [
    "Your Meterline LLM Cost Report",
    "",
    `Current monthly spend: ${currentSpend}`,
    `Optimized monthly spend: ${optimizedSpend}`,
    `Estimated monthly savings: ${monthlySavings} (${params.summary.savingsPct.toFixed(1)}%)`,
    `Estimated annual savings: ${annualSavings}`,
    "",
    `View your shareable report (PII stripped): ${params.publicUrl}`,
  ].join("\n");

  try {
    const { error } = await resend.emails.send({
      from: fromEmail,
      to: params.toEmail,
      subject: `Your Meterline LLM Cost Report — ${monthlySavings}/mo potential savings`,
      html,
      text,
    });

    if (error) {
      return {
        sent: false,
        warning: `Report saved, but email delivery failed (${error.message}). You can copy your report link below.`,
      };
    }

    return { sent: true };
  } catch {
    return {
      sent: false,
      warning:
        "Report saved, but email delivery failed unexpectedly. You can copy your report link below.",
    };
  }
}
