import { z } from "zod";
import { MODEL_CATALOG } from "@/lib/models/catalog";

export const providerIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
]);

export const taskTypeSchema = z.enum([
  "chat",
  "classification",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
]);

export const qualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
]);

export const workloadFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Workload name must be at least 2 characters.")
      .max(80, "Workload name must be 80 characters or fewer."),
    provider: providerIdSchema,
    modelId: z.string().min(1, "Select a model."),
    monthlyRequests: z.coerce
      .number({ invalid_type_error: "Enter a valid number of monthly requests." })
      .int("Monthly requests must be a whole number.")
      .min(1, "Monthly requests must be at least 1.")
      .max(1_000_000_000, "Monthly requests cannot exceed 1 billion."),
    avgInputTokens: z.coerce
      .number({ invalid_type_error: "Enter a valid average input token count." })
      .int("Input tokens must be a whole number.")
      .min(1, "Average input tokens must be at least 1.")
      .max(2_000_000, "Average input tokens cannot exceed 2,000,000."),
    avgOutputTokens: z.coerce
      .number({ invalid_type_error: "Enter a valid average output token count." })
      .int("Output tokens must be a whole number.")
      .min(1, "Average output tokens must be at least 1.")
      .max(200_000, "Average output tokens cannot exceed 200,000."),
    taskType: taskTypeSchema,
    qualityRequirement: qualityRequirementSchema,
    repeatedPrefixPct: z.coerce
      .number({ invalid_type_error: "Enter a percentage between 0 and 100." })
      .min(0, "Repeated prefix percentage cannot be negative.")
      .max(100, "Repeated prefix percentage cannot exceed 100%."),
    batchEligiblePct: z.coerce
      .number({ invalid_type_error: "Enter a percentage between 0 and 100." })
      .min(0, "Batch-eligible percentage cannot be negative.")
      .max(100, "Batch-eligible percentage cannot exceed 100%."),
  })
  .superRefine((data, ctx) => {
    const model = MODEL_CATALOG.find(
      (item) => item.id === data.modelId && item.provider === data.provider
    );
    if (!model) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: "Selected model does not belong to the chosen provider.",
      });
    }
  });

export const workloadLineSchema = workloadFormSchema.and(
  z.object({
    id: z.string().min(1),
    updatedAt: z.string().min(1),
  })
);

export type WorkloadFormValues = z.infer<typeof workloadFormSchema>;
