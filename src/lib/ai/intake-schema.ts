import { z } from "zod";
import { MODEL_CATALOG } from "@/lib/models/catalog";
import {
  providerIdSchema,
  qualityRequirementSchema,
  taskTypeSchema,
} from "@/lib/validation/workload";

export const MAX_INTAKE_DESCRIPTION_LENGTH = 2500;

export const fieldProvenanceSchema = z.enum(["provided", "inferred", "missing"]);
export type FieldProvenance = z.infer<typeof fieldProvenanceSchema>;

export const workloadFieldSourcesSchema = z.object({
  name: fieldProvenanceSchema,
  provider: fieldProvenanceSchema,
  modelId: fieldProvenanceSchema,
  monthlyRequests: fieldProvenanceSchema,
  avgInputTokens: fieldProvenanceSchema,
  avgOutputTokens: fieldProvenanceSchema,
  taskType: fieldProvenanceSchema,
  qualityRequirement: fieldProvenanceSchema,
  repeatedPrefixPct: fieldProvenanceSchema,
  batchEligiblePct: fieldProvenanceSchema,
});

export type WorkloadFieldSources = z.infer<typeof workloadFieldSourcesSchema>;

export const extractedWorkloadSchema = z
  .object({
    name: z.string().trim().min(1).max(80).nullable(),
    provider: providerIdSchema.nullable(),
    modelId: z.string().trim().min(1).nullable(),
    monthlyRequests: z.number().int().min(1).max(1_000_000_000).nullable(),
    avgInputTokens: z.number().int().min(1).max(2_000_000).nullable(),
    avgOutputTokens: z.number().int().min(1).max(200_000).nullable(),
    taskType: taskTypeSchema.nullable(),
    qualityRequirement: qualityRequirementSchema.nullable(),
    repeatedPrefixPct: z.number().min(0).max(100).nullable(),
    batchEligiblePct: z.number().min(0).max(100).nullable(),
    fieldSources: workloadFieldSourcesSchema,
    reasoningNote: z.string().trim().max(300).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.modelId !== null) {
      const match = MODEL_CATALOG.find((m) => m.id === data.modelId);
      if (!match) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["modelId"],
          message: `Unknown modelId "${data.modelId}" is not in the verified catalogue.`,
        });
      } else if (data.provider !== null && match.provider !== data.provider) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["modelId"],
          message: `Model "${data.modelId}" does not belong to provider "${data.provider}".`,
        });
      }
    }
  });

export type ExtractedWorkload = z.infer<typeof extractedWorkloadSchema>;

export const intakeExtractionResponseSchema = z.object({
  workloads: z.array(extractedWorkloadSchema).min(1).max(10),
  ambiguities: z.array(z.string().trim().max(240)).max(10).default([]),
});

export type IntakeExtractionResponse = z.infer<
  typeof intakeExtractionResponseSchema
>;

export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please enter at least 10 characters describing your LLM workload.")
    .max(
      MAX_INTAKE_DESCRIPTION_LENGTH,
      `Description must be ${MAX_INTAKE_DESCRIPTION_LENGTH} characters or fewer.`
    ),
});

export type ParseIntakeResult =
  | { ok: true; data: IntakeExtractionResponse }
  | { ok: false; error: string; code: "INVALID_JSON" | "SCHEMA_VALIDATION_FAILED" };

export function parseAndValidateIntakeJson(rawContent: string): ParseIntakeResult {
  const cleaned = rawContent
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return {
      ok: false,
      code: "INVALID_JSON",
      error: "The AI response was not valid JSON.",
    };
  }

  const validated = intakeExtractionResponseSchema.safeParse(parsed);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    return {
      ok: false,
      code: "SCHEMA_VALIDATION_FAILED",
      error: firstIssue
        ? `Invalid AI extraction output (${firstIssue.path.join(".") || "root"}): ${firstIssue.message}`
        : "The AI response did not match the required workload schema.",
    };
  }

  return { ok: true, data: validated.data };
}
