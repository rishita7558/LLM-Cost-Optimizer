"use client";

import { useMemo, useState } from "react";
import { Layers, Plus, Sparkles, Trash2 } from "lucide-react";
import { ResultsDashboard } from "@/components/results/results-dashboard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { IntakeReviewPanel } from "@/components/workload/intake-review-panel";
import { NlIntakePanel } from "@/components/workload/nl-intake-panel";
import { WorkloadCard } from "@/components/workload/workload-card";
import { WorkloadForm } from "@/components/workload/workload-form";
import { useWorkloadDrafts } from "@/hooks/use-workload-drafts";
import type { ExtractedWorkload } from "@/lib/ai/intake-schema";
import { optimizePortfolio } from "@/lib/cost-engine";
import type { WorkloadFormInput, WorkloadLine } from "@/types/workload";

const SAMPLE_WORKLOADS: WorkloadFormInput[] = [
  {
    name: "Customer support assistant",
    provider: "openai",
    modelId: "gpt-4.1",
    monthlyRequests: 40000,
    avgInputTokens: 1800,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 60,
    batchEligiblePct: 0,
  },
  {
    name: "Nightly ticket tagging",
    provider: "anthropic",
    modelId: "claude-sonnet-5-5",
    monthlyRequests: 200000,
    avgInputTokens: 600,
    avgOutputTokens: 80,
    taskType: "classification",
    qualityRequirement: "cheapest_that_works",
    repeatedPrefixPct: 45,
    batchEligiblePct: 100,
  },
];

const numberFormatter = new Intl.NumberFormat("en-US");

export function DashboardClient() {
  const {
    workloads,
    isHydrated,
    addWorkload,
    updateWorkload,
    deleteWorkload,
    clearWorkloads,
    replaceWorkloads,
  } = useWorkloadDrafts();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingWorkload, setEditingWorkload] = useState<WorkloadLine | null>(
    null
  );
  const [pendingReview, setPendingReview] = useState<{
    workloads: ExtractedWorkload[];
    ambiguities: string[];
  } | null>(null);

  const totalMonthlyRequests = workloads.reduce(
    (sum, item) => sum + item.monthlyRequests,
    0
  );
  const totalMonthlyTokens = workloads.reduce(
    (sum, item) =>
      sum + item.monthlyRequests * (item.avgInputTokens + item.avgOutputTokens),
    0
  );

  const portfolioSummary = useMemo(() => {
    if (!isHydrated || workloads.length === 0) return null;
    return optimizePortfolio(workloads);
  }, [isHydrated, workloads]);

  const handleOpenAdd = () => {
    setEditingWorkload(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (workload: WorkloadLine) => {
    setEditingWorkload(workload);
    setIsFormOpen(true);
  };

  const handleFormSubmit = (values: WorkloadFormInput) => {
    if (editingWorkload) {
      updateWorkload(editingWorkload.id, values);
    } else {
      addWorkload(values);
    }
    setIsFormOpen(false);
    setEditingWorkload(null);
  };

  const handleLoadSamples = () => {
    replaceWorkloads(SAMPLE_WORKLOADS);
    setIsFormOpen(false);
    setEditingWorkload(null);
    setPendingReview(null);
  };

  const handleConfirmExtracted = (confirmed: WorkloadFormInput[]) => {
    for (const item of confirmed) {
      addWorkload(item);
    }
    setPendingReview(null);
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Workload Analyzer
            </h1>
            <Badge variant="secondary">Drafts auto-saved</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Define each LLM endpoint or batch job in your stack. Drafts persist
            locally in your browser across reloads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {workloads.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearWorkloads}
              className="gap-1.5 text-slate-300"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all
            </Button>
          )}
          <Button type="button" onClick={handleOpenAdd} className="gap-1.5">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add workload
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="bg-slate-900/50">
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Configured workloads
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-white">
              {isHydrated ? workloads.length : "—"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/50">
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Total monthly requests
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-white">
              {isHydrated ? numberFormatter.format(totalMonthlyRequests) : "—"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/50">
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Est. monthly token volume
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-white">
              {isHydrated ? numberFormatter.format(totalMonthlyTokens) : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Plain-English AI Intake */}
      <NlIntakePanel
        onExtracted={(extracted, ambiguities) => {
          setPendingReview({ workloads: extracted, ambiguities });
          setIsFormOpen(false);
        }}
        onFallbackManual={() => {
          setPendingReview(null);
          handleOpenAdd();
        }}
      />

      {/* Extracted Workload Review (must confirm before saving) */}
      {pendingReview && (
        <IntakeReviewPanel
          extracted={pendingReview.workloads}
          ambiguities={pendingReview.ambiguities}
          onConfirm={handleConfirmExtracted}
          onDiscard={() => setPendingReview(null)}
        />
      )}

      {/* Add / Edit Workload Form */}
      {isFormOpen && (
        <WorkloadForm
          key={editingWorkload?.id ?? "new"}
          initialValue={editingWorkload}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setIsFormOpen(false);
            setEditingWorkload(null);
          }}
        />
      )}

      {/* Workload List or Empty State */}
      {!isHydrated ? (
        <Card className="bg-slate-900/40">
          <CardContent className="py-12 text-center text-sm text-slate-400">
            Loading saved workload drafts…
          </CardContent>
        </Card>
      ) : workloads.length === 0 ? (
        <Card className="border-dashed border-slate-700/80 bg-slate-900/30">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-teal-400">
              <Layers className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-white">
              No workloads configured yet
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-400">
              Add your first production LLM endpoint or batch job to prepare a
              cost optimization breakdown, or load two sample workloads to
              explore the interface.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button type="button" onClick={handleOpenAdd} className="gap-1.5">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add your first workload
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleLoadSamples}
                className="gap-1.5"
              >
                <Sparkles className="h-4 w-4 text-teal-400" aria-hidden="true" />
                Load sample workloads
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          <div className="space-y-4">
            {workloads.map((workload) => (
              <WorkloadCard
                key={workload.id}
                workload={workload}
                onEdit={handleOpenEdit}
                onDelete={deleteWorkload}
              />
            ))}
          </div>

          {portfolioSummary && (
            <div className="border-t border-slate-800/80 pt-8">
              <div className="mb-5">
                <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  Deterministic Cost Optimization Results
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Computed locally from verified provider rate cards. Email
                  capture is optional and appears below your results.
                </p>
              </div>
              <ResultsDashboard
                workloads={workloads}
                summary={portfolioSummary}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
