"use client";

import { useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { WorkloadCostBreakdown } from "@/lib/cost-engine";
import { getModelOption, getProviderName } from "@/lib/models/catalog";
import type { WorkloadLine } from "@/types/workload";

interface WorkloadBreakdownListProps {
  workloads: WorkloadLine[];
  breakdowns: WorkloadCostBreakdown[];
}

const currencyFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFmt = new Intl.NumberFormat("en-US");

export function WorkloadBreakdownList({
  workloads,
  breakdowns,
}: WorkloadBreakdownListProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      {breakdowns.map((item) => {
        const sourceWorkload = workloads.find((w) => w.id === item.workloadId);
        const isExpanded = Boolean(expandedIds[item.workloadId]);
        const recommendedModel = getModelOption(item.recommendedModelId);
        const primaryReason =
          item.ledger.find((l) => l.applied)?.explanation ??
          "Already running on the most cost-effective eligible configuration.";

        return (
          <Card key={item.workloadId} className="bg-slate-900/60">
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-base">
                      {item.workloadName}
                    </CardTitle>
                    {sourceWorkload && (
                      <Badge variant="secondary" className="font-mono text-xs">
                        {numberFmt.format(sourceWorkload.monthlyRequests)} req/mo
                      </Badge>
                    )}
                    <Badge variant="default">
                      {item.savingsPct.toFixed(1)}% saved
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
                    <span>
                      {getProviderName(item.currentProvider)} ·{" "}
                      <code className="text-xs text-slate-200">
                        {item.currentModelName}
                      </code>
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 text-teal-400"
                      aria-hidden="true"
                    />
                    <span className="font-medium text-teal-300">
                      {recommendedModel
                        ? `${getProviderName(recommendedModel.provider)} · `
                        : ""}
                      <code className="text-xs">{item.recommendedModelName}</code>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-400">
                      {currencyFmt.format(item.baselineMonthlyCostUsd)} →{" "}
                      <span className="font-semibold text-teal-300">
                        {currencyFmt.format(item.optimizedMonthlyCostUsd)}
                      </span>
                      /mo
                    </p>
                    <p className="font-mono text-sm font-semibold text-white">
                      Save {currencyFmt.format(item.totalMonthlySavingsUsd)}/mo
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => toggleExpand(item.workloadId)}
                    aria-expanded={isExpanded}
                    className="gap-1"
                  >
                    {isExpanded ? (
                      <>
                        Hide details
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        Details
                        <ChevronDown
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <p className="text-xs leading-relaxed text-slate-300">
                {primaryReason}
              </p>

              {isExpanded && (
                <div className="space-y-5 border-t border-slate-800 pt-4">
                  {/* Sequential Calculation Ledger */}
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Sequential Calculation Ledger (No Double-Counting)
                    </h4>
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400">
                            <th className="py-2 pr-3 font-medium">Step</th>
                            <th className="py-2 pr-3 font-medium">Savings</th>
                            <th className="py-2 pr-3 font-medium">Remaining</th>
                            <th className="py-2 font-medium">Explanation</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {item.ledger.map((entry) => (
                            <tr key={entry.lever}>
                              <td className="py-2 pr-3 font-medium text-slate-200 whitespace-nowrap">
                                {entry.label}
                                {entry.isAssumedContractDiscount && (
                                  <Badge
                                    variant="amber"
                                    className="ml-2 px-1.5 py-0 text-[10px]"
                                  >
                                    Assumption
                                  </Badge>
                                )}
                              </td>
                              <td className="py-2 pr-3 font-mono text-teal-300 whitespace-nowrap">
                                -{currencyFmt.format(entry.incrementalSavingsUsd)}
                              </td>
                              <td className="py-2 pr-3 font-mono text-slate-200 whitespace-nowrap">
                                {currencyFmt.format(entry.remainingCostUsd)}
                              </td>
                              <td className="py-2 text-slate-400">
                                {entry.explanation}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Top 3 Eligible Model Alternatives */}
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Top 3 Eligible Model Alternatives (Verified Rate Cards)
                    </h4>
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400">
                            <th className="py-2 pr-3 font-medium">Provider</th>
                            <th className="py-2 pr-3 font-medium">Model</th>
                            <th className="py-2 pr-3 font-medium">Tier</th>
                            <th className="py-2 pr-3 font-medium">
                              In / Out ($/1M)
                            </th>
                            <th className="py-2 pr-3 font-medium">
                              Est. Monthly
                            </th>
                            <th className="py-2 font-medium">Trade-off</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {item.topAlternatives.map((alt) => {
                            const modelMeta = getModelOption(alt.modelId);
                            return (
                              <tr key={alt.modelId}>
                                <td className="py-2 pr-3 text-slate-300 whitespace-nowrap">
                                  {alt.providerName}
                                </td>
                                <td className="py-2 pr-3 font-medium text-white whitespace-nowrap">
                                  {alt.modelName}
                                </td>
                                <td className="py-2 pr-3 capitalize text-slate-300 whitespace-nowrap">
                                  {alt.tier}
                                </td>
                                <td className="py-2 pr-3 font-mono text-slate-300 whitespace-nowrap">
                                  {modelMeta
                                    ? `$${modelMeta.pricing.inputPer1M.toFixed(2)} / $${modelMeta.pricing.outputPer1M.toFixed(2)}`
                                    : "—"}
                                </td>
                                <td className="py-2 pr-3 font-mono text-teal-300 whitespace-nowrap">
                                  {currencyFmt.format(
                                    alt.estimatedMonthlyCostUsd
                                  )}
                                </td>
                                <td className="py-2 text-slate-400">
                                  {alt.tradeOff}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
