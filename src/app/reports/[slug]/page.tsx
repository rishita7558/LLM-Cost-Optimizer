import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/brand/site-chrome";
import { ResultsDashboard } from "@/components/results/results-dashboard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getPublicReportBySlug } from "@/lib/database/report-store";
import { buildReportMetadata } from "@/lib/reports/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);
  return buildReportMetadata(report, slug);
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);

  if (!report) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader showNavLinks={false} />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default" className="gap-1">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Sanitized Public Report
              </Badge>
              <span className="font-mono text-xs text-slate-400">
                Pricing v{report.pricingVersion}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              LLM Cost Optimization Report
            </h1>
            <p className="text-xs text-slate-400">
              Private contact details and company names are stripped from this
              public view.
            </p>
          </div>

          <Link href="/dashboard">
            <Button variant="outline" size="sm" className="gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Run your own audit
            </Button>
          </Link>
        </div>

        <ResultsDashboard
          workloads={report.workloads}
          summary={report.summary}
          isPublicView
        />
      </main>
      <SiteFooter />
    </div>
  );
}
