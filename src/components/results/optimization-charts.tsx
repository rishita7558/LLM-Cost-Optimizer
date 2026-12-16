"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PortfolioCostSummary } from "@/lib/cost-engine";

interface OptimizationChartsProps {
  summary: PortfolioCostSummary;
}

const currencyFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

function formatDollarAxis(value: number): string {
  if (value >= 1000) return `$${(value / 1000).toFixed(1)}k`;
  return `$${value.toFixed(0)}`;
}

export function OptimizationCharts({ summary }: OptimizationChartsProps) {
  const workloadComparisonData = summary.workloads.map((w) => ({
    name:
      w.workloadName.length > 18
        ? `${w.workloadName.slice(0, 17)}…`
        : w.workloadName,
    Current: Number(w.baselineMonthlyCostUsd.toFixed(2)),
    Optimized: Number(w.optimizedMonthlyCostUsd.toFixed(2)),
  }));

  const leverData = [
    {
      lever: "Downgrade",
      savings: Number(summary.leverTotalsUsd.modelDowngradeUsd.toFixed(2)),
      color: "#2DD4BF",
    },
    {
      lever: "Caching",
      savings: Number(summary.leverTotalsUsd.promptCachingUsd.toFixed(2)),
      color: "#38BDF8",
    },
    {
      lever: "Batch",
      savings: Number(summary.leverTotalsUsd.batchProcessingUsd.toFixed(2)),
      color: "#818CF8",
    },
    {
      lever: "Routing",
      savings: Number(summary.leverTotalsUsd.intelligentRoutingUsd.toFixed(2)),
      color: "#FBBF24",
    },
    {
      lever: "Committed (20%*)",
      savings: Number(summary.leverTotalsUsd.committedCapacityUsd.toFixed(2)),
      color: "#34D399",
    },
  ];

  const totalSpendData = [
    {
      label: "Monthly Spend",
      Current: Number(summary.currentMonthlyCostUsd.toFixed(2)),
      Optimized: Number(summary.optimizedMonthlyCostUsd.toFixed(2)),
      Savings: Number(summary.totalMonthlySavingsUsd.toFixed(2)),
    },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Chart 1: Current vs Optimized + Per-Workload Comparison */}
      <Card className="bg-slate-900/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Current vs. optimized expenditure (USD/mo)
          </CardTitle>
          <p className="text-xs text-slate-400">
            Zero-based axis showing actual per-workload spend before and after
            sequential optimization.
          </p>
        </CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={
                  workloadComparisonData.length > 1
                    ? workloadComparisonData
                    : totalSpendData.map((d) => ({
                        name: d.label,
                        Current: d.Current,
                        Optimized: d.Optimized,
                      }))
                }
                margin={{ top: 10, right: 12, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#94A3B8", fontSize: 12 }}
                  axisLine={{ stroke: "#334155" }}
                />
                <YAxis
                  domain={[0, "auto"]}
                  tickFormatter={formatDollarAxis}
                  tick={{ fill: "#94A3B8", fontSize: 12 }}
                  axisLine={{ stroke: "#334155" }}
                />
                <Tooltip
                  cursor={{ fill: "rgba(148, 163, 184, 0.1)" }}
                  formatter={(value: number) => currencyFmt.format(value)}
                  contentStyle={{
                    backgroundColor: "#0F172A",
                    borderColor: "#334155",
                    borderRadius: "8px",
                    color: "#F8FAFC",
                    fontSize: "12px",
                  }}
                  labelStyle={{ color: "#F8FAFC", fontWeight: 600 }}
                  itemStyle={{ color: "#E2E8F0" }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", color: "#CBD5E1" }} />
                <Bar dataKey="Current" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Optimized" fill="#2DD4BF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Chart 2: Optimization Lever Contribution */}
      <Card className="bg-slate-900/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Monthly savings by optimization lever
          </CardTitle>
          <p className="text-xs text-slate-400">
            Incremental savings from the calculation ledger (no double-counting).
            *Committed 20% is an assignment assumption.
          </p>
        </CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={leverData}
                margin={{ top: 10, right: 12, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis
                  dataKey="lever"
                  tick={{ fill: "#94A3B8", fontSize: 11 }}
                  axisLine={{ stroke: "#334155" }}
                />
                <YAxis
                  domain={[0, "auto"]}
                  tickFormatter={formatDollarAxis}
                  tick={{ fill: "#94A3B8", fontSize: 12 }}
                  axisLine={{ stroke: "#334155" }}
                />
                <Tooltip
                  cursor={{ fill: "rgba(148, 163, 184, 0.1)" }}
                  formatter={(value: number) => [
                    currencyFmt.format(value),
                    "Monthly Savings",
                  ]}
                  contentStyle={{
                    backgroundColor: "#0F172A",
                    borderColor: "#334155",
                    borderRadius: "8px",
                    color: "#F8FAFC",
                    fontSize: "12px",
                  }}
                  labelStyle={{ color: "#F8FAFC", fontWeight: 600 }}
                  itemStyle={{ color: "#2DD4BF", fontWeight: 500 }}
                />
                <Bar dataKey="savings" radius={[4, 4, 0, 0]}>
                  {leverData.map((entry) => (
                    <Cell key={entry.lever} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
