"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type {
  ExtractedWorkload,
  FieldProvenance,
} from "@/lib/ai/intake-schema";
import {
  getModelsByProvider,
  PROVIDERS,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
} from "@/lib/models/catalog";
import { workloadFormSchema } from "@/lib/validation/workload";
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadFormInput,
} from "@/types/workload";

interface IntakeReviewPanelProps {
  extracted: ExtractedWorkload[];
  ambiguities: string[];
  onConfirm: (confirmed: WorkloadFormInput[]) => void;
  onDiscard: () => void;
}

interface EditableDraft {
  name: string;
  provider: ProviderId | "";
  modelId: string;
  monthlyRequests: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  taskType: TaskType | "";
  qualityRequirement: QualityRequirement | "";
  repeatedPrefixPct: string;
  batchEligiblePct: string;
  fieldSources: ExtractedWorkload["fieldSources"];
  reasoningNote?: string;
}

function toEditableDraft(item: ExtractedWorkload): EditableDraft {
  return {
    name: item.name ?? "",
    provider: item.provider ?? "",
    modelId: item.modelId ?? "",
    monthlyRequests:
      item.monthlyRequests !== null ? String(item.monthlyRequests) : "",
    avgInputTokens:
      item.avgInputTokens !== null ? String(item.avgInputTokens) : "",
    avgOutputTokens:
      item.avgOutputTokens !== null ? String(item.avgOutputTokens) : "",
    taskType: item.taskType ?? "",
    qualityRequirement: item.qualityRequirement ?? "",
    repeatedPrefixPct:
      item.repeatedPrefixPct !== null ? String(item.repeatedPrefixPct) : "",
    batchEligiblePct:
      item.batchEligiblePct !== null ? String(item.batchEligiblePct) : "",
    fieldSources: { ...item.fieldSources },
    reasoningNote: item.reasoningNote,
  };
}

function ProvenanceBadge({ source }: { source: FieldProvenance }) {
  if (source === "provided") {
    return (
      <Badge variant="default" className="px-1.5 py-0 text-[10px]">
        Provided
      </Badge>
    );
  }
  if (source === "inferred") {
    return (
      <Badge variant="amber" className="px-1.5 py-0 text-[10px]">
        AI-inferred
      </Badge>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md border border-rose-500/40 bg-rose-500/10 px-1.5 py-0 text-[10px] font-medium text-rose-300">
      Missing
    </span>
  );
}

export function IntakeReviewPanel({
  extracted,
  ambiguities,
  onConfirm,
  onDiscard,
}: IntakeReviewPanelProps) {
  const [drafts, setDrafts] = useState<EditableDraft[]>(() =>
    extracted.map(toEditableDraft)
  );
  const [rowErrors, setRowErrors] = useState<
    Record<number, Partial<Record<keyof WorkloadFormInput, string>>>
  >({});

  const updateDraft = <K extends keyof EditableDraft>(
    index: number,
    field: K,
    value: EditableDraft[K]
  ) => {
    setDrafts((prev) =>
      prev.map((draft, idx) => {
        if (idx !== index) return draft;
        const nextSources = { ...draft.fieldSources };
        if (field in nextSources) {
          nextSources[field as keyof EditableDraft["fieldSources"]] =
            "provided";
        }
        return {
          ...draft,
          [field]: value,
          fieldSources: nextSources,
        };
      })
    );
    setRowErrors((prev) => ({
      ...prev,
      [index]: { ...(prev[index] ?? {}), [field]: undefined },
    }));
  };

  const handleProviderChange = (index: number, provider: ProviderId | "") => {
    const models = provider ? getModelsByProvider(provider) : [];
    const firstModel = models[0]?.id ?? "";
    setDrafts((prev) =>
      prev.map((draft, idx) =>
        idx === index
          ? {
              ...draft,
              provider,
              modelId: firstModel,
              fieldSources: {
                ...draft.fieldSources,
                provider: "provided",
                modelId: firstModel ? "inferred" : "missing",
              },
            }
          : draft
      )
    );
  };

  const handleRemoveRow = (index: number) => {
    setDrafts((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleConfirmAll = () => {
    const nextErrors: Record<
      number,
      Partial<Record<keyof WorkloadFormInput, string>>
    > = {};
    const validatedRows: WorkloadFormInput[] = [];

    drafts.forEach((draft, idx) => {
      const parsed = workloadFormSchema.safeParse({
        name: draft.name,
        provider: draft.provider,
        modelId: draft.modelId,
        monthlyRequests:
          draft.monthlyRequests === "" ? undefined : Number(draft.monthlyRequests),
        avgInputTokens:
          draft.avgInputTokens === "" ? undefined : Number(draft.avgInputTokens),
        avgOutputTokens:
          draft.avgOutputTokens === "" ? undefined : Number(draft.avgOutputTokens),
        taskType: draft.taskType,
        qualityRequirement: draft.qualityRequirement,
        repeatedPrefixPct:
          draft.repeatedPrefixPct === ""
            ? undefined
            : Number(draft.repeatedPrefixPct),
        batchEligiblePct:
          draft.batchEligiblePct === ""
            ? undefined
            : Number(draft.batchEligiblePct),
      });

      if (!parsed.success) {
        const fieldErrs: Partial<Record<keyof WorkloadFormInput, string>> = {};
        for (const issue of parsed.error.issues) {
          const field = issue.path[0] as keyof WorkloadFormInput | undefined;
          if (field && !fieldErrs[field]) {
            fieldErrs[field] = issue.message;
          }
        }
        nextErrors[idx] = fieldErrs;
      } else {
        validatedRows.push(parsed.data);
      }
    });

    if (Object.keys(nextErrors).length > 0) {
      setRowErrors(nextErrors);
      return;
    }

    onConfirm(validatedRows);
  };

  return (
    <Card className="border-teal-500/40 bg-slate-900/90">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-4">
        <div className="space-y-1">
          <CardTitle className="text-lg">
            Review extracted workloads before confirming
          </CardTitle>
          <p className="text-xs text-slate-400">
            Verify AI-inferred assumptions and fill in any missing values
            highlighted in red.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-300">
            <ProvenanceBadge source="provided" /> <span>From your text</span>
            <ProvenanceBadge source="inferred" /> <span>AI-inferred</span>
            <ProvenanceBadge source="missing" /> <span>Needs your input</span>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onDiscard}
          aria-label="Discard extracted workloads"
        >
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>

      <CardContent className="space-y-5">
        {ambiguities.length > 0 && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
            <p className="font-semibold text-amber-300">
              Clarifications needed:
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {ambiguities.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-4">
          {drafts.map((draft, idx) => {
            const models = draft.provider
              ? getModelsByProvider(draft.provider)
              : [];
            const errors = rowErrors[idx] ?? {};

            return (
              <div
                key={idx}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="font-mono text-xs text-teal-400">
                      EXTRACTED LINE #{idx + 1}
                    </span>
                    {draft.reasoningNote && (
                      <p className="text-xs text-slate-400">
                        {draft.reasoningNote}
                      </p>
                    )}
                  </div>
                  {drafts.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveRow(idx)}
                      aria-label={`Remove extracted line ${idx + 1}`}
                      className="text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                    <div className="flex items-center justify-between">
                      <Label htmlFor={`rev-name-${idx}`}>Name</Label>
                      <ProvenanceBadge source={draft.fieldSources.name} />
                    </div>
                    <Input
                      id={`rev-name-${idx}`}
                      value={draft.name}
                      onChange={(e) => updateDraft(idx, "name", e.target.value)}
                    />
                    {errors.name && (
                      <p className="text-xs text-rose-400">{errors.name}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label htmlFor={`rev-provider-${idx}`}>Provider</Label>
                      <ProvenanceBadge source={draft.fieldSources.provider} />
                    </div>
                    <Select
                      id={`rev-provider-${idx}`}
                      value={draft.provider}
                      onChange={(e) =>
                        handleProviderChange(
                          idx,
                          e.target.value as ProviderId | ""
                        )
                      }
                    >
                      <option value="">Select provider…</option>
                      {PROVIDERS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </Select>
                    {errors.provider && (
                      <p className="text-xs text-rose-400">{errors.provider}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label htmlFor={`rev-model-${idx}`}>Model</Label>
                      <ProvenanceBadge source={draft.fieldSources.modelId} />
                    </div>
                    <Select
                      id={`rev-model-${idx}`}
                      value={draft.modelId}
                      onChange={(e) =>
                        updateDraft(idx, "modelId", e.target.value)
                      }
                      disabled={!draft.provider}
                    >
                      <option value="">Select model…</option>
                      {models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.tier})
                        </option>
                      ))}
                    </Select>
                    {errors.modelId && (
                      <p className="text-xs text-rose-400">{errors.modelId}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label htmlFor={`rev-req-${idx}`}>Monthly requests</Label>
                      <ProvenanceBadge
                        source={draft.fieldSources.monthlyRequests}
                      />
                    </div>
                    <Input
                      id={`rev-req-${idx}`}
                      type="number"
                      min={1}
                      placeholder="Required"
                      value={draft.monthlyRequests}
                      onChange={(e) =>
                        updateDraft(idx, "monthlyRequests", e.target.value)
                      }
                    />
                    {errors.monthlyRequests && (
                      <p className="text-xs text-rose-400">
                        {errors.monthlyRequests}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label htmlFor={`rev-in-${idx}`}>Avg input tokens</Label>
                      <ProvenanceBadge
                        source={draft.fieldSources.avgInputTokens}
                      />
                    </div>
                    <Input
                      id={`rev-in-${idx}`}
                      type="number"
                      min={1}
                      placeholder="e.g. 1200"
                      value={draft.avgInputTokens}
                      onChange={(e) =>
                        updateDraft(idx, "avgInputTokens", e.target.value)
                      }
                    />
                    {errors.avgInputTokens && (
                      <p className="text-xs text-rose-400">
                        {errors.avgInputTokens}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label htmlFor={`rev-out-${idx}`}>
                        Avg output tokens
                      </Label>
                      <ProvenanceBadge
                        source={draft.fieldSources.avgOutputTokens}
                      />
                    </div>
                    <Input
                      id={`rev-out-${idx}`}
                      type="number"
                      min={1}
                      placeholder="e.g. 300"
                      value={draft.avgOutputTokens}
                      onChange={(e) =>
                        updateDraft(idx, "avgOutputTokens", e.target.value)
                      }
                    />
                    {errors.avgOutputTokens && (
                      <p className="text-xs text-rose-400">
                        {errors.avgOutputTokens}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label htmlFor={`rev-task-${idx}`}>Task type</Label>
                      <ProvenanceBadge source={draft.fieldSources.taskType} />
                    </div>
                    <Select
                      id={`rev-task-${idx}`}
                      value={draft.taskType}
                      onChange={(e) =>
                        updateDraft(idx, "taskType", e.target.value as TaskType)
                      }
                    >
                      <option value="">Select task…</option>
                      {Object.entries(TASK_TYPE_LABELS).map(([k, meta]) => (
                        <option key={k} value={k}>
                          {meta.label}
                        </option>
                      ))}
                    </Select>
                    {errors.taskType && (
                      <p className="text-xs text-rose-400">{errors.taskType}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label htmlFor={`rev-qual-${idx}`}>Quality bar</Label>
                      <ProvenanceBadge
                        source={draft.fieldSources.qualityRequirement}
                      />
                    </div>
                    <Select
                      id={`rev-qual-${idx}`}
                      value={draft.qualityRequirement}
                      onChange={(e) =>
                        updateDraft(
                          idx,
                          "qualityRequirement",
                          e.target.value as QualityRequirement
                        )
                      }
                    >
                      <option value="">Select quality…</option>
                      {Object.entries(QUALITY_REQUIREMENT_LABELS).map(
                        ([k, meta]) => (
                          <option key={k} value={k}>
                            {meta.label}
                          </option>
                        )
                      )}
                    </Select>
                    {errors.qualityRequirement && (
                      <p className="text-xs text-rose-400">
                        {errors.qualityRequirement}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <Label htmlFor={`rev-prefix-${idx}`}>Prefix %</Label>
                        <ProvenanceBadge
                          source={draft.fieldSources.repeatedPrefixPct}
                        />
                      </div>
                      <Input
                        id={`rev-prefix-${idx}`}
                        type="number"
                        min={0}
                        max={100}
                        placeholder="0-100"
                        value={draft.repeatedPrefixPct}
                        onChange={(e) =>
                          updateDraft(idx, "repeatedPrefixPct", e.target.value)
                        }
                      />
                      {errors.repeatedPrefixPct && (
                        <p className="text-xs text-rose-400">
                          {errors.repeatedPrefixPct}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <Label htmlFor={`rev-batch-${idx}`}>Batch %</Label>
                        <ProvenanceBadge
                          source={draft.fieldSources.batchEligiblePct}
                        />
                      </div>
                      <Input
                        id={`rev-batch-${idx}`}
                        type="number"
                        min={0}
                        max={100}
                        placeholder="0-100"
                        value={draft.batchEligiblePct}
                        onChange={(e) =>
                          updateDraft(idx, "batchEligiblePct", e.target.value)
                        }
                      />
                      {errors.batchEligiblePct && (
                        <p className="text-xs text-rose-400">
                          {errors.batchEligiblePct}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {Object.keys(rowErrors).length > 0 && (
          <div className="flex items-center gap-2 text-xs text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Please complete all highlighted required fields before confirming.
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800 pt-4">
          <Button type="button" variant="outline" onClick={onDiscard}>
            Discard
          </Button>
          <Button
            type="button"
            onClick={handleConfirmAll}
            disabled={drafts.length === 0}
            className="gap-1.5"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Confirm & add {drafts.length} workload
            {drafts.length === 1 ? "" : "s"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
