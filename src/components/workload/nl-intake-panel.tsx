"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, Sparkles, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ExtractedWorkload,
  MAX_INTAKE_DESCRIPTION_LENGTH,
} from "@/lib/ai/intake-schema";

const EXAMPLE_DESCRIPTION =
  "We operate a customer support bot using GPT-4-class models. We process around 40,000 conversations monthly with a long shared system prompt. We also classify 200,000 support tickets every night.";

interface NlIntakePanelProps {
  onExtracted: (workloads: ExtractedWorkload[], ambiguities: string[]) => void;
  onFallbackManual: () => void;
}

export function NlIntakePanel({
  onExtracted,
  onFallbackManual,
}: NlIntakePanelProps) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedLength = description.trim().length;
  const isOverLimit = description.length > MAX_INTAKE_DESCRIPTION_LENGTH;

  const handleExtract = async () => {
    if (trimmedLength < 10 || isOverLimit) {
      setError(
        `Please enter between 10 and ${MAX_INTAKE_DESCRIPTION_LENGTH} characters.`
      );
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });

      const data = (await res.json()) as {
        workloads?: ExtractedWorkload[];
        ambiguities?: string[];
        error?: string;
      };

      if (!res.ok || !data.workloads) {
        setError(
          data.error ??
            "Could not extract workloads automatically. Your text is preserved—please continue manually."
        );
        return;
      }

      onExtracted(data.workloads, data.ambiguities ?? []);
    } catch {
      setError(
        "Network error while contacting the extraction endpoint. Your text is preserved—please use manual entry."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="border-slate-800 bg-slate-900/60">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-teal-400" aria-hidden="true" />
            <CardTitle className="text-base">
              Describe your workloads in plain English
            </CardTitle>
            <Badge variant="default">Optional AI helper</Badge>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setDescription(EXAMPLE_DESCRIPTION);
              setError(null);
            }}
            disabled={isLoading}
          >
            Insert example
          </Button>
        </div>
        <p className="text-xs leading-relaxed text-slate-400">
          Paste a rough description of your LLM endpoints, models, and traffic.
          We will extract structured fields for your review before any cost
          math runs.
        </p>
      </CardHeader>

      <CardContent className="space-y-3">
        <div>
          <label htmlFor="nl-workload-input" className="sr-only">
            Plain-English workload description
          </label>
          <textarea
            id="nl-workload-input"
            rows={4}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (error) setError(null);
            }}
            placeholder={EXAMPLE_DESCRIPTION}
            disabled={isLoading}
            className="w-full rounded-lg border border-slate-700/90 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:border-teal-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 disabled:opacity-60"
          />
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              AI only parses text into fields; it never calculates savings.
            </span>
            <span
              className={
                isOverLimit ? "font-mono text-rose-400" : "font-mono text-slate-400"
              }
            >
              {description.length} / {MAX_INTAKE_DESCRIPTION_LENGTH}
            </span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onFallbackManual}
              className="shrink-0 gap-1.5"
            >
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              Use manual form
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onFallbackManual}
            disabled={isLoading}
          >
            Enter manually instead
          </Button>
          <Button
            type="button"
            onClick={handleExtract}
            disabled={isLoading || trimmedLength < 10 || isOverLimit}
            className="gap-1.5"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Extracting workloads…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Extract workloads
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
