import { NextRequest, NextResponse } from "next/server";
import { optimizePortfolio } from "@/lib/cost-engine";
import { saveReportAndLead } from "@/lib/database/report-store";
import { sendReportEmail } from "@/lib/email/resend";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { saveReportAndLeadSchema } from "@/lib/validation/leads";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

function getBaseUrl(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\/$/, "");
  return request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = saveReportAndLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Please check your workload and email fields.",
      },
      { status: 400 }
    );
  }

  const clientIp = getClientIp(request);
  const ipLimit = checkRateLimit(`reports:ip:${clientIp}`, 10, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many report submissions from your IP. Please wait a few minutes and try again.",
      },
      { status: 429 }
    );
  }

  const emailLimit = checkRateLimit(
    `reports:email:${parsed.data.email.toLowerCase()}`,
    5,
    60 * 60 * 1000
  );
  if (!emailLimit.allowed) {
    return NextResponse.json(
      {
        error:
          "You have recently saved multiple reports with this email. Please wait before submitting again.",
      },
      { status: 429 }
    );
  }

  try {
    // Always recompute deterministically on the server
    const summary = optimizePortfolio(parsed.data.workloads);
    const qualifiedForCall = summary.totalMonthlySavingsUsd >= 1000;

    const { publicSlug } = await saveReportAndLead(
      parsed.data.workloads,
      summary,
      {
        email: parsed.data.email,
        companyName: parsed.data.companyName,
        role: parsed.data.role,
        monthlySpendBand: parsed.data.monthlySpendBand,
        qualifiedForCall,
      }
    );

    const publicUrl = `${getBaseUrl(request)}/reports/${publicSlug}`;
    const emailResult = await sendReportEmail({
      toEmail: parsed.data.email,
      publicUrl,
      summary,
    });

    return NextResponse.json({
      slug: publicSlug,
      publicUrl,
      emailSent: emailResult.sent,
      emailWarning: emailResult.warning,
      qualifiedForCall,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save report.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
