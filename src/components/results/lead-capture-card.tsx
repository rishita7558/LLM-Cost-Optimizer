"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { MONTHLY_SPEND_BANDS } from "@/lib/validation/leads";
import type { WorkloadLine } from "@/types/workload";

interface LeadCaptureCardProps {
  workloads: WorkloadLine[];
  monthlySavingsUsd: number;
}

export function LeadCaptureCard({
  workloads,
  monthlySavingsUsd,
}: LeadCaptureCardProps) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");

  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedReport, setSavedReport] = useState<{
    slug: string;
    publicUrl: string;
    emailSent: boolean;
    emailWarning?: string;
    qualifiedForCall: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg(null);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workloads,
          email: email.trim(),
          companyName: companyName.trim() || undefined,
          role: role.trim() || undefined,
          monthlySpendBand: monthlySpendBand || undefined,
        }),
      });

      const data = (await res.json()) as {
        slug?: string;
        publicUrl?: string;
        emailSent?: boolean;
        emailWarning?: string;
        qualifiedForCall?: boolean;
        error?: string;
      };

      if (!res.ok || !data.slug || !data.publicUrl) {
        setStatus("error");
        setErrorMsg(data.error ?? "Could not save report. Please try again.");
        return;
      }

      setSavedReport({
        slug: data.slug,
        publicUrl: data.publicUrl,
        emailSent: Boolean(data.emailSent),
        emailWarning: data.emailWarning,
        qualifiedForCall: Boolean(data.qualifiedForCall),
      });
      setStatus("success");
    } catch {
      setStatus("error");
      setErrorMsg("Network error while saving your report. Please try again.");
    }
  };

  const handleCopy = async () => {
    if (!savedReport) return;
    try {
      await navigator.clipboard.writeText(savedReport.publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <Card id="save-report-card" className="border-slate-800 bg-slate-900/80">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-teal-400" aria-hidden="true" />
          <CardTitle className="text-lg">
            Save & share this optimization report
          </CardTitle>
        </div>
        <p className="text-xs leading-relaxed text-slate-400">
          Receive a permanent link via email and generate a sanitized public
          report URL (your email and company name are stripped from the public
          view).
          {monthlySavingsUsd > 1000 &&
            " High-savings reports also qualify for a Meterline capacity review."}
        </p>
      </CardHeader>

      <CardContent>
        {status === "success" && savedReport ? (
          <div className="space-y-4 rounded-xl border border-teal-500/30 bg-teal-500/5 p-5">
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-white">
                Report saved and ready to share
              </h4>
              <p className="text-xs text-slate-300">
                {savedReport.emailSent
                  ? `We sent a summary and link to ${email}.`
                  : savedReport.emailWarning ??
                    "Your report is saved. Copy the link below to share it."}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                readOnly
                value={savedReport.publicUrl}
                aria-label="Shareable public report URL"
                className="font-mono text-xs"
              />
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleCopy}
                  className="gap-1.5"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-teal-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </Button>
                <Link href={`/reports/${savedReport.slug}`}>
                  <Button type="button" size="sm" className="gap-1.5">
                    Open report
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="lead-email">
                  Work or personal email <span className="text-rose-400">*</span>
                </Label>
                <Input
                  id="lead-email"
                  type="email"
                  required
                  placeholder="alex@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-company">Company name (optional)</Label>
                <Input
                  id="lead-company"
                  type="text"
                  placeholder="Acme AI"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-role">Role (optional)</Label>
                <Input
                  id="lead-role"
                  type="text"
                  placeholder="CTO, Staff Engineer, Founder…"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-spend">
                  Monthly LLM spend band (optional)
                </Label>
                <Select
                  id="lead-spend"
                  value={monthlySpendBand}
                  onChange={(e) => setMonthlySpendBand(e.target.value)}
                >
                  <option value="">Select spend band…</option>
                  {MONTHLY_SPEND_BANDS.map((band) => (
                    <option key={band} value={band}>
                      {band}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {status === "error" && errorMsg && (
              <p role="alert" className="text-xs text-rose-400">
                {errorMsg}
              </p>
            )}

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={status === "loading"}
                className="gap-1.5"
              >
                {status === "loading" ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Saving report…
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Email & generate shareable link
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
