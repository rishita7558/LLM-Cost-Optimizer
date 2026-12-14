import { z } from "zod";
import { workloadLineSchema } from "@/lib/validation/workload";

export const MONTHLY_SPEND_BANDS = [
  "Under $500/mo",
  "$500 – $2,500/mo",
  "$2,500 – $10,000/mo",
  "$10,000 – $50,000/mo",
  "$50,000+/mo",
] as const;

export const saveReportAndLeadSchema = z.object({
  workloads: z
    .array(workloadLineSchema)
    .min(1, "Add at least one workload before saving a report.")
    .max(20, "A single report can contain at most 20 workloads."),
  email: z
    .string()
    .trim()
    .email("Enter a valid work or personal email address.")
    .max(254, "Email address is too long."),
  companyName: z
    .string()
    .trim()
    .max(100, "Company name must be 100 characters or fewer.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  role: z
    .string()
    .trim()
    .max(80, "Role must be 80 characters or fewer.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  monthlySpendBand: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});

export const priceAlertSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(254, "Email address is too long."),
  stack: z
    .array(
      z.object({
        provider: z.string().min(1).max(40),
        modelId: z.string().min(1).max(80),
      })
    )
    .min(1)
    .max(20),
});

export type SaveReportAndLeadInput = z.infer<typeof saveReportAndLeadSchema>;
export type PriceAlertInput = z.infer<typeof priceAlertSchema>;
