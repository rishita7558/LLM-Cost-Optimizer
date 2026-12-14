"use client";

import { Card, CardContent } from "@/components/ui/card";
import { BusinessThresholdBanner } from "@/components/results/business-threshold-banner";
import { LeadCaptureCard } from "@/components/results/lead-capture-card";
import { OptimizationCharts } from "@/components/results/optimization-charts";
import { WorkloadBreakdownList } from "@/components/results/workload-breakdown-list";
import type { PortfolioCostSummary } from "@/lib/cost-engine";
import type { WorkloadLine } from "@/types/workload";

interface ResultsDashboardProps {
  workloads: WorkloadLine[];
  summary: PortfolioCostSummary;
  isPublicView?: boolean;
}

const currencyFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

export function ResultsDashboard({
  workloads,
  summary,
  isPublicView = false,
}: ResultsDashboardProps) {
  const scrollToLeadCapture = () => {
    const el = document.getElementById("save-report-card");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section aria-label="Optimization results" className="space-y-6">
      {/* Task 1: Prominent Financial Headline Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-slate-900/70">
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Current monthly spend
            </p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-white sm:text-3xl">
              {currencyFmt.format(summary.currentMonthlyCostUsd)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-teal-500/30 bg-slate-900/70">
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-teal-400">
              Optimized monthly spend
            </p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-teal-300 sm:text-3xl">
              {currencyFmt.format(summary.optimizedMonthlyCostUsd)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/70">
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Monthly savings
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <p className="font-mono text-2xl font-bold text-white sm:text-3xl">
                {currencyFmt.format(summary.totalMonthlySavingsUsd)}
              </p>
              <span className="font-mono text-sm font-semibold text-teal-400">
                ({summary.savingsPct.toFixed(1)}%)
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/70">
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Annual savings
            </p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-300 sm:text-3xl">
              {currencyFmt.format(summary.annualSavingsUsd)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Task 5: Business Thresholds (> $1,000/mo or < $50/mo) */}
      {!isPublicView && (
        <BusinessThresholdBanner
          monthlySavingsUsd={summary.totalMonthlySavingsUsd}
          workloads={workloads}
          onBookCallClick={scrollToLeadCapture}
        />
      )}

      {/* Task 4: Recharts Visualizations */}
      <OptimizationCharts summary={summary} />

      {/* Task 2 & 3: Per-Workload Breakdown & Top-3 Alternatives */}
      <div className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Per-workload breakdown & model comparisons
          </h2>
          <p className="text-xs text-slate-400">
            Expand any workload to inspect the sequential calculation ledger and
            top three eligible model alternatives.
          </p>
        </div>
        <WorkloadBreakdownList
          workloads={workloads}
          breakdowns={summary.workloads}
        />
      </div>

      {/* Task 7: Post-Results Lead Capture (never shown before results or on public view) */}
      {!isPublicView && (
        <LeadCaptureCard
          workloads={workloads}
          monthlySavingsUsd={summary.totalMonthlySavingsUsd}
        />
      )}
    </section>
  );
}
