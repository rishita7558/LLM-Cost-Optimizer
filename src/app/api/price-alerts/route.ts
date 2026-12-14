import { NextRequest, NextResponse } from "next/server";
import { savePriceAlertSubscription } from "@/lib/database/report-store";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { priceAlertSchema } from "@/lib/validation/leads";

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
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = priceAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Please provide a valid email address.",
      },
      { status: 400 }
    );
  }

  const clientIp = getClientIp(request);
  const limit = checkRateLimit(`alerts:ip:${clientIp}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const result = await savePriceAlertSubscription(
      parsed.data.email,
      parsed.data.stack
    );

    return NextResponse.json({
      subscribed: true,
      alreadySubscribed: result.alreadySubscribed,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to subscribe.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
