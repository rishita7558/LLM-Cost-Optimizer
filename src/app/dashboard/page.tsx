import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/brand/site-chrome";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export const metadata: Metadata = {
  title: "Workload Analyzer",
  description:
    "Configure your production LLM workloads across six providers to prepare a deterministic cost optimization audit.",
};

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader showNavLinks={false} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <DashboardClient />
      </main>
      <SiteFooter />
    </div>
  );
}
