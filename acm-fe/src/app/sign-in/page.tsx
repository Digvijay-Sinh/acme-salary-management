import type { Metadata } from "next";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Wallet,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { SignInForm } from "@/components/auth/sign-in-form";
import { BentoCard, InnerPanel } from "@/components/shared/bento-card";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "HR Manager Sign In — ACME Pay",
  description: "Sign in with your ACME HR credentials to manage compensation.",
};

const BEFORE_ITEMS = [
  "Silent formula errors & broken VLOOKUPs across tabs",
  "Partial CSV uploads corrupt records mid-import",
  "Overwritten cells erase who approved what",
  "Hours stitching country sheets for one answer",
];

const AFTER_ITEMS = [
  "Structured 3-pillar pay bands & automatic totals",
  "Atomic Excel import catches bad rows before commit",
  "Immutable audit trail on every edit & soft-delete",
  "Find & update any employee in under 30 seconds",
];

export default function SignInPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between max-w-7xl mx-auto px-unit-4 md:px-unit-6 py-unit-5 gap-unit-5">
      {/* Minimal Auth Top Bar */}
      <header className="flex items-center justify-between gap-unit-4 px-unit-1">
        <Link
          href="/"
          className="flex items-center gap-unit-3 rounded-control focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2"
        >
          <span className="size-9 rounded-control bg-orange text-on-accent flex items-center justify-center shrink-0">
            <Wallet className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-medium text-text">ACME Pay</span>
            <span className="text-xs text-text-2">
              Global Compensation Workspace
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-unit-3">
          <Badge variant="success" className="hidden sm:inline-flex">
            <ShieldCheck aria-hidden="true" />
            <span>Audit logging active</span>
          </Badge>
          <ThemeToggle />
        </div>
      </header>

      {/* Main 12-Column Soft Bento Auth Split */}
      <main className="flex-1 flex items-center py-unit-2">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-unit-5 items-stretch">
          {/* Left 7 Cols: Problem-Focused Editorial Panel */}
          <BentoCard
            aria-label="Why ACME Pay"
            className="lg:col-span-7"
            contentClassName="flex-1 flex flex-col justify-between gap-unit-6"
          >
            <div className="flex flex-col gap-unit-3">
              <div className="flex flex-wrap items-center gap-unit-2">
                <Badge variant="highlight">
                  <Zap aria-hidden="true" />
                  <span>No more salary spreadsheets</span>
                </Badge>
                <Badge variant="default">
                  <span>Built for global HR teams</span>
                </Badge>
              </div>

              <h1 className="text-2xl md:text-3xl font-medium text-text text-balance mt-unit-1">
                Stop losing hours to broken salary spreadsheets.
              </h1>

              <p className="text-sm text-text-2 max-w-prose text-pretty">
                When compensation lives across versioned Excel files, one wrong
                formula corrupts payroll, audits take days, and answering “how
                do we pay people?” feels impossible.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-unit-4">
              <InnerPanel className="border-orange/30 flex flex-col gap-unit-3">
                <div className="flex items-center justify-between gap-unit-2">
                  <Badge variant="warning">
                    <X aria-hidden="true" />
                    <span>Before · Excel files</span>
                  </Badge>
                  <span className="text-xs text-text-3">Fragile</span>
                </div>
                <ul className="flex flex-col gap-unit-2">
                  {BEFORE_ITEMS.map((item) => (
                    <li key={item} className="flex items-start gap-unit-2">
                      <XCircle
                        className="size-4 text-orange-ink dark:text-orange mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-xs text-text-2">{item}</span>
                    </li>
                  ))}
                </ul>
              </InnerPanel>

              <InnerPanel className="border-green/30 flex flex-col gap-unit-3">
                <div className="flex items-center justify-between gap-unit-2">
                  <Badge variant="success">
                    <Check aria-hidden="true" />
                    <span>After · ACME Pay</span>
                  </Badge>
                  <span className="text-xs text-text-3">Traceable</span>
                </div>
                <ul className="flex flex-col gap-unit-2">
                  {AFTER_ITEMS.map((item) => (
                    <li key={item} className="flex items-start gap-unit-2">
                      <CheckCircle2
                        className="size-4 text-green-ink dark:text-green mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-xs text-text">{item}</span>
                    </li>
                  ))}
                </ul>
              </InnerPanel>
            </div>
          </BentoCard>

          {/* Right 5 Cols: Focused Sign-In Card */}
          <BentoCard
            aria-label="HR Manager sign in"
            className="lg:col-span-5"
            contentClassName="flex-1 flex flex-col justify-between gap-unit-5"
          >
            <div className="flex flex-col gap-unit-5">
              <div className="flex flex-col gap-unit-2">
                <div className="flex items-center justify-between gap-unit-2">
                  <h2 className="text-lg font-medium text-text">Sign in</h2>
                  <Badge variant="neutral">HR Manager</Badge>
                </div>
                <p className="text-xs text-text-2 text-pretty">
                  Enter your ACME HR credentials to manage compensation.
                </p>
              </div>

              <SignInForm />
            </div>

            <InnerPanel className="flex items-center gap-unit-2">
              <Lock
                className="size-4 text-green-ink dark:text-green shrink-0"
                aria-hidden="true"
              />
              <span className="text-xs text-text-2">
                Protected HR Manager session · Every sign-in and salary update
                is recorded in the audit trail.
              </span>
            </InnerPanel>
          </BentoCard>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-unit-2 px-unit-1">
        <span className="text-xs text-text-2">
          ACME Global Compensation · Internal Use Only
        </span>
        <span className="text-xs text-text-2">
          Need access? Contact People Operations
        </span>
      </footer>
    </div>
  );
}
