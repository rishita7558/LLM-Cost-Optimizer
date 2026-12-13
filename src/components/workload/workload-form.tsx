"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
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
  WorkloadLine,
} from "@/types/workload";

interface WorkloadFormProps {
  initialValue?: WorkloadLine | null;
  onSubmit: (values: WorkloadFormInput) => void;
  onCancel: () => void;
}

type FieldErrors = Partial<Record<keyof WorkloadFormInput, string>>;

function getDefaultValues(initialValue?: WorkloadLine | null): WorkloadFormInput {
  if (initialValue) {
    return {
      name: initialValue.name,
      provider: initialValue.provider,
      modelId: initialValue.modelId,
      monthlyRequests: initialValue.monthlyRequests,
      avgInputTokens: initialValue.avgInputTokens,
      avgOutputTokens: initialValue.avgOutputTokens,
      taskType: initialValue.taskType,
      qualityRequirement: initialValue.qualityRequirement,
      repeatedPrefixPct: initialValue.repeatedPrefixPct,
      batchEligiblePct: initialValue.batchEligiblePct,
    };
  }

  return {
    name: "",
    provider: "openai",
    modelId: "gpt-4.1-mini",
    monthlyRequests: 40000,
    avgInputTokens: 1200,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 40,
    batchEligiblePct: 0,
  };
}

export function WorkloadForm({
  initialValue,
  onSubmit,
  onCancel,
}: WorkloadFormProps) {
  const [values, setValues] = useState<WorkloadFormInput>(() =>
    getDefaultValues(initialValue)
  );
  const [errors, setErrors] = useState<FieldErrors>({});

  const availableModels = getModelsByProvider(values.provider);

  const handleProviderChange = (provider: ProviderId) => {
    const models = getModelsByProvider(provider);
    const firstModel = models[0]?.id ?? "";
    setValues((prev) => ({
      ...prev,
      provider,
      modelId: firstModel,
    }));
    setErrors((prev) => ({ ...prev, provider: undefined, modelId: undefined }));
  };

  const updateField = <K extends keyof WorkloadFormInput>(
    key: K,
    value: WorkloadFormInput[K]
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = workloadFormSchema.safeParse(values);
    if (!result.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof WorkloadFormInput | undefined;
        if (field && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    onSubmit(result.data);
  };

  return (
    <Card className="border-teal-500/30 bg-slate-900/90">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div>
          <CardTitle className="text-lg">
            {initialValue ? "Edit workload" : "Add workload"}
          </CardTitle>
          <p className="mt-1 text-xs text-slate-400">
            Configure one production endpoint or batch job. Drafts save
            automatically to your browser.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onCancel}
          aria-label="Close workload form"
        >
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="wl-name">Workload name</Label>
              <Input
                id="wl-name"
                placeholder="e.g., Customer support bot or Nightly ticket tagging"
                value={values.name}
                onChange={(e) => updateField("name", e.target.value)}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && (
                <p className="text-xs text-rose-400">{errors.name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wl-provider">Current provider</Label>
              <Select
                id="wl-provider"
                value={values.provider}
                onChange={(e) =>
                  handleProviderChange(e.target.value as ProviderId)
                }
              >
                {PROVIDERS.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.name}
                  </option>
                ))}
              </Select>
              {errors.provider && (
                <p className="text-xs text-rose-400">{errors.provider}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wl-model">Current model</Label>
              <Select
                id="wl-model"
                value={values.modelId}
                onChange={(e) => updateField("modelId", e.target.value)}
              >
                {availableModels.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name} ({model.tier})
                  </option>
                ))}
              </Select>
              {errors.modelId && (
                <p className="text-xs text-rose-400">{errors.modelId}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wl-task">Task type</Label>
              <Select
                id="wl-task"
                value={values.taskType}
                onChange={(e) =>
                  updateField("taskType", e.target.value as TaskType)
                }
              >
                {Object.entries(TASK_TYPE_LABELS).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </Select>
              <p className="text-xs text-slate-400">
                {TASK_TYPE_LABELS[values.taskType].hint}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wl-quality">Quality requirement</Label>
              <Select
                id="wl-quality"
                value={values.qualityRequirement}
                onChange={(e) =>
                  updateField(
                    "qualityRequirement",
                    e.target.value as QualityRequirement
                  )
                }
              >
                {Object.entries(QUALITY_REQUIREMENT_LABELS).map(
                  ([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.label}
                    </option>
                  )
                )}
              </Select>
              <p className="text-xs text-slate-400">
                {QUALITY_REQUIREMENT_LABELS[values.qualityRequirement].description}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wl-requests">Monthly requests</Label>
              <Input
                id="wl-requests"
                type="number"
                min={1}
                step={1}
                value={values.monthlyRequests}
                onChange={(e) =>
                  updateField("monthlyRequests", Number(e.target.value))
                }
                aria-invalid={Boolean(errors.monthlyRequests)}
              />
              {errors.monthlyRequests && (
                <p className="text-xs text-rose-400">{errors.monthlyRequests}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="wl-input-tokens">Avg input tokens</Label>
                <Input
                  id="wl-input-tokens"
                  type="number"
                  min={1}
                  step={1}
                  value={values.avgInputTokens}
                  onChange={(e) =>
                    updateField("avgInputTokens", Number(e.target.value))
                  }
                  aria-invalid={Boolean(errors.avgInputTokens)}
                />
                {errors.avgInputTokens && (
                  <p className="text-xs text-rose-400">
                    {errors.avgInputTokens}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="wl-output-tokens">Avg output tokens</Label>
                <Input
                  id="wl-output-tokens"
                  type="number"
                  min={1}
                  step={1}
                  value={values.avgOutputTokens}
                  onChange={(e) =>
                    updateField("avgOutputTokens", Number(e.target.value))
                  }
                  aria-invalid={Boolean(errors.avgOutputTokens)}
                />
                {errors.avgOutputTokens && (
                  <p className="text-xs text-rose-400">
                    {errors.avgOutputTokens}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wl-prefix-pct">
                Repeated input prefix (%)
              </Label>
              <Input
                id="wl-prefix-pct"
                type="number"
                min={0}
                max={100}
                step={1}
                value={values.repeatedPrefixPct}
                onChange={(e) =>
                  updateField("repeatedPrefixPct", Number(e.target.value))
                }
                aria-invalid={Boolean(errors.repeatedPrefixPct)}
              />
              <p className="text-xs text-slate-400">
                System prompt or shared context eligible for prompt caching.
              </p>
              {errors.repeatedPrefixPct && (
                <p className="text-xs text-rose-400">
                  {errors.repeatedPrefixPct}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wl-batch-pct">
                Batch-eligible requests (%)
              </Label>
              <Input
                id="wl-batch-pct"
                type="number"
                min={0}
                max={100}
                step={1}
                value={values.batchEligiblePct}
                onChange={(e) =>
                  updateField("batchEligiblePct", Number(e.target.value))
                }
                aria-invalid={Boolean(errors.batchEligiblePct)}
              />
              <p className="text-xs text-slate-400">
                Share of traffic that can wait up to 24 hours for completion.
              </p>
              {errors.batchEligiblePct && (
                <p className="text-xs text-rose-400">
                  {errors.batchEligiblePct}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800 pt-4">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit">
              {initialValue ? "Save changes" : "Add workload"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
