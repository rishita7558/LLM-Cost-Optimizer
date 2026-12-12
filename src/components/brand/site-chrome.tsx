import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MeterlineLogo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="26"
          height="26"
          rx="7"
          fill="#0F172A"
          stroke="#1E293B"
          strokeWidth="1.5"
        />
        <path
          d="M7 18.5V11.5L11.5 15.5L16 9.5L21 14"
          stroke="#2DD4BF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="21" cy="14" r="2" fill="#2DD4BF" />
      </svg>
      <span className="text-base font-semibold tracking-tight text-white">
        Meterline
      </span>
    </span>
  );
}

interface SiteHeaderProps {
  showNavLinks?: boolean;
}

export function SiteHeader({ showNavLinks = true }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070B14]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
        >
          <MeterlineLogo />
        </Link>

        {showNavLinks && (
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm text-slate-300 md:flex"
          >
            <a
              href="#how-it-works"
              className="transition-colors hover:text-white"
            >
              How it works
            </a>
            <a href="#features" className="transition-colors hover:text-white">
              Optimization levers
            </a>
            <a href="#faq" className="transition-colors hover:text-white">
              FAQ
            </a>
          </nav>
        )}

        <div className="flex items-center gap-3">
          <Link href="/dashboard">
            <Button size="sm" className="gap-1.5">
              Analyze my LLM costs
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#060911] py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-2">
          <MeterlineLogo />
          <p className="max-w-md text-xs leading-relaxed text-slate-400">
            Deterministic LLM spend analysis built for engineering teams.
            Calculations trace directly to published provider rate cards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
          <Link href="/dashboard" className="hover:text-slate-200">
            Workload Analyzer
          </Link>
          <a href="#how-it-works" className="hover:text-slate-200">
            How it works
          </a>
          <a href="#faq" className="hover:text-slate-200">
            FAQ
          </a>
        </div>
      </div>
    </footer>
  );
}
