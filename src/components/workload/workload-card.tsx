"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getModelOption,
  getProviderName,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
} from "@/lib/models/catalog";
import type { WorkloadLine } from "@/types/workload";

interface WorkloadCardProps {
  workload: WorkloadLine;
  onEdit: (workload: WorkloadLine) => void;
  onDelete: (id: string) => void;
}

const numberFormatter = new Intl.NumberFormat("en-US");

export function WorkloadCard({
  workload,
  onEdit,
  onDelete,
}: WorkloadCardProps) {
  const model = getModelOption(workload.modelId);
  const providerName = getProviderName(workload.provider);
  const taskLabel = TASK_TYPE_LABELS[workload.taskType].label;
  const qualityLabel =
    QUALITY_REQUIREMENT_LABELS[workload.qualityRequirement].label;

  return (
    <Card className="transition-colors hover:border-slate-700">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base">{workload.name}</CardTitle>
            <Badge variant="secondary">{taskLabel}</Badge>
            {model && (
              <Badge variant="default" className="capitalize">
                {model.tier}
              </Badge>
            )}
          </div>
          <p className="text-sm text-slate-300">
            {providerName} ·{" "}
            <span className="font-mono text-xs text-teal-300">
              {model?.name ?? workload.modelId}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onEdit(workload)}
            aria-label={`Edit ${workload.name}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onDelete(workload.id)}
            aria-label={`Delete ${workload.name}`}
            className="text-slate-400 hover:text-rose-400"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        <dl className="grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-3 text-xs sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <dt className="text-slate-400">Monthly requests</dt>
            <dd className="mt-0.5 font-mono text-sm font-medium text-white">
              {numberFormatter.format(workload.monthlyRequests)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Avg tokens (in / out)</dt>
            <dd className="mt-0.5 font-mono text-sm font-medium text-white">
              {numberFormatter.format(workload.avgInputTokens)} /{" "}
              {numberFormatter.format(workload.avgOutputTokens)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Quality bar</dt>
            <dd className="mt-0.5 text-sm font-medium text-slate-200">
              {qualityLabel}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Repeated prefix</dt>
            <dd className="mt-0.5 font-mono text-sm font-medium text-white">
              {workload.repeatedPrefixPct}%
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Batch eligible</dt>
            <dd className="mt-0.5 font-mono text-sm font-medium text-white">
              {workload.batchEligiblePct}%
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
