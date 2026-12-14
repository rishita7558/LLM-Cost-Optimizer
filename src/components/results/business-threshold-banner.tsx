"use client";

import { useState } from "react";
import { ArrowRight, Bell, CheckCircle2, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { WorkloadLine } from "@/types/workload";

interface BusinessThresholdBannerProps {
  monthlySavingsUsd: number;
  workloads: WorkloadLine[];
  onBookCallClick?: () => void;
}

const currencyFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function BusinessThresholdBanner({
  monthlySavingsUsd,
  workloads,
  onBookCallClick,
}: BusinessThresholdBannerProps) {
  const [alertEmail, setAlertEmail] = useState("");
  const [alertStatus, setAlertStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  if (monthlySavingsUsd > 1000) {
    return (
      <Card className="border-teal-500/40 bg-gradient-to-r from-teal-500/10 via-slate-900/80 to-slate-900/90">
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-400">
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              High-Savings Opportunity ({currencyFmt.format(monthlySavingsUsd)}/mo)
            </div>
            <h3 className="text-lg font-semibold text-white">
              Capture even more with Meterline committed capacity & routing
            </h3>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-300">
              At your token volume, Meterline’s committed-use API capacity and
              automated routing gateway can lock in volume discounts without
              requiring you to manage multi-provider rate limits yourself.
            </p>
          </div>

          {onBookCallClick && (
            <Button
              type="button"
              onClick={onBookCallClick}
              className="shrink-0 gap-1.5"
            >
              Save report & request call
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  if (monthlySavingsUsd < 50) {
    const handleAlertSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!alertEmail.trim()) return;
      setAlertStatus("loading");
      setAlertMessage(null);

      try {
        const res = await fetch("/api/price-alerts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: alertEmail.trim(),
            stack: workloads.map((w) => ({
              provider: w.provider,
              modelId: w.modelId,
            })),
          }),
        });
        const data = (await res.json()) as {
          subscribed?: boolean;
          alreadySubscribed?: boolean;
          error?: string;
        };
        if (!res.ok) {
          setAlertStatus("error");
          setAlertMessage(data.error ?? "Failed to subscribe.");
          return;
        }
        setAlertStatus("success");
        setAlertMessage(
          data.alreadySubscribed
            ? "You are already subscribed to price-drop alerts for this stack."
            : "Subscribed! We will notify you when provider prices drop for your models."
        );
      } catch {
        setAlertStatus("error");
        setAlertMessage("Network error while subscribing. Please try again.");
      }
    };

    return (
      <Card className="border-slate-700/80 bg-slate-900/60">
        <CardContent className="space-y-3 p-6">
          <div className="flex items-start gap-3">
            <Bell
              className="mt-0.5 h-5 w-5 shrink-0 text-teal-400"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white">
                Your stack is already lean
              </h3>
              <p className="text-xs leading-relaxed text-slate-300">
                Estimated savings are under $50/month. Rather than inventing
                artificial savings, we recommend keeping your current setup and
                signing up for provider price-drop alerts.
              </p>
            </div>
          </div>

          {alertStatus === "success" ? (
            <div className="flex items-center gap-2 text-xs text-teal-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{alertMessage}</span>
            </div>
          ) : (
            <form
              onSubmit={handleAlertSubmit}
              className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              <label htmlFor="price-alert-email" className="sr-only">
                Email for price drop alerts
              </label>
              <Input
                id="price-alert-email"
                type="email"
                required
                placeholder="you@company.com — tell me when prices drop for my stack"
                value={alertEmail}
                onChange={(e) => setAlertEmail(e.target.value)}
                className="sm:max-w-md"
              />
              <Button
                type="submit"
                variant="secondary"
                disabled={alertStatus === "loading"}
              >
                {alertStatus === "loading"
                  ? "Subscribing…"
                  : "Notify me on price drops"}
              </Button>
            </form>
          )}

          {alertStatus === "error" && alertMessage && (
            <p className="text-xs text-rose-400">{alertMessage}</p>
          )}
        </CardContent>
      </Card>
    );
  }

  return null;
}
