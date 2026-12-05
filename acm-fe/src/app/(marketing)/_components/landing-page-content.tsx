import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroCompareCard } from "./hero-compare-card";
import { AiCopilotSection } from "./ai-copilot-section";

const SPECIFICATIONS = [
  {
    title: "3-pillar pay masters",
    description:
      "Org Levels, Job Groups, and Location Multipliers stay independent so market updates take one edit, not 500.",
  },
  {
    title: "10,000-row speed",
    description:
      "Instant search, multi-filter paging, and one-click filtered Excel export whenever finance needs a snapshot.",
  },
  {
    title: "Soft-delete lifecycle",
    description:
      "Offboarded employees are marked as left while preserving every historical salary and approval forever.",
  },
  {
    title: "Immutable audit trail",
    description:
      "Filter, search, and sort every change across employees, pay scales, job groups, and locations.",
  },
];

export function LandingPageContent() {
  return (
    <>
      <header className="border-b border-[#E4E2DC] bg-[#F7F6F2]">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] rounded"
          >
            <span className="w-7 h-7 rounded bg-[#141413] text-[#F7F6F2] flex items-center justify-center font-[family-name:var(--font-marketing-mono)] text-xs font-medium">
              A
            </span>
            <span className="text-sm font-semibold tracking-tight text-[#141413]">
              ACME Pay
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-8 text-[13px] text-[#57554E]"
          >
            <a
              href="#transformation"
              className="hover:text-[#141413] transition-colors"
            >
              Why ACME Pay
            </a>
            <a
              href="#ai-intelligence"
              className="hover:text-[#141413] transition-colors"
            >
              AI Copilot
            </a>
            <a
              href="#specifications"
              className="hover:text-[#141413] transition-colors"
            >
              Architecture
            </a>
            <a
              href="#pricing"
              className="hover:text-[#141413] transition-colors"
            >
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/sign-in"
              className="text-[13px] font-medium text-[#57554E] hover:text-[#141413] px-3 py-1.5 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#141413] text-[#F7F6F2] text-[13px] font-medium hover:bg-[#2C2C2A] transition-colors"
            >
              <span>Start trial</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section
          id="transformation"
          aria-label="Product overview"
          className="border-b border-[#E4E2DC]"
        >
          <div className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="flex items-center gap-2 text-xs font-[family-name:var(--font-marketing-mono)] uppercase tracking-[0.12em] text-[#57554E]">
                <span>Global Compensation SaaS</span>
                <span>·</span>
                <span>10,000+ Employee Scale</span>
              </div>

              <h1 className="font-[family-name:var(--font-marketing-serif)] text-[42px] sm:text-[52px] leading-[1.06] tracking-[-0.02em] text-[#141413] text-balance">
                One source of truth for every salary, in every country.
              </h1>

              <p className="text-[15px] sm:text-base text-[#57554E] leading-relaxed max-w-xl text-pretty">
                Spreadsheets break when you scale across borders. ACME Pay
                replaces fragile Excel files with decoupled 3-pillar pay bands,
                atomic bulk imports, and AI that catches pay drift before
                payroll runs.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/sign-in"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#141413] text-[#F7F6F2] text-sm font-medium hover:bg-[#2C2C2A] transition-colors"
                >
                  <span>Start 14-day SaaS trial</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <a
                  href="#ai-intelligence"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-white border border-[#D8D5CD] text-[#141413] text-sm font-medium hover:bg-[#F0EFEA] transition-colors"
                >
                  <span>Explore live workspace</span>
                </a>
              </div>

              <div className="pt-4 border-t border-[#E4E2DC] grid grid-cols-3 gap-4">
                <div>
                  <div className="font-[family-name:var(--font-marketing-mono)] text-lg font-medium text-[#141413] tabular-nums">
                    &lt; 30s
                  </div>
                  <div className="text-xs text-[#57554E]">
                    Update any record
                  </div>
                </div>
                <div>
                  <div className="font-[family-name:var(--font-marketing-mono)] text-lg font-medium text-[#141413] tabular-nums">
                    100%
                  </div>
                  <div className="text-xs text-[#57554E]">
                    Atomic import checks
                  </div>
                </div>
                <div>
                  <div className="font-[family-name:var(--font-marketing-mono)] text-lg font-medium text-[#141413] tabular-nums">
                    0
                  </div>
                  <div className="text-xs text-[#57554E]">
                    Lost audit history
                  </div>
                </div>
              </div>
            </div>

            <HeroCompareCard />
          </div>
        </section>

        <AiCopilotSection />

        <section
          id="specifications"
          aria-label="Platform architecture and SaaS pricing"
          className="max-w-[1280px] mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
        >
          <div className="lg:col-span-7 flex flex-col gap-4">
            <span className="font-[family-name:var(--font-marketing-mono)] text-xs uppercase tracking-[0.12em] text-[#57554E]">
              Why teams replace Excel with ACME Pay
            </span>
            <div className="divide-y divide-[#E4E2DC] border-y border-[#E4E2DC]">
              {SPECIFICATIONS.map((spec) => (
                <div
                  key={spec.title}
                  className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 items-baseline"
                >
                  <div className="sm:col-span-4 text-sm font-semibold text-[#141413]">
                    {spec.title}
                  </div>
                  <div className="sm:col-span-8 text-sm text-[#57554E]">
                    {spec.description}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            id="pricing"
            className="lg:col-span-5 bg-white border border-[#D8D5CD] rounded-xl p-6 shadow-[0_8px_30px_rgba(20,20,19,0.05)] flex flex-col gap-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#141413]">
                ACME Pay SaaS
              </span>
              <span className="font-[family-name:var(--font-marketing-mono)] text-xs px-2.5 py-0.5 rounded bg-[#F0EFEA] text-[#57554E]">
                SOC 2 · SAML SSO
              </span>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="font-[family-name:var(--font-marketing-serif)] text-5xl text-[#141413] tabular-nums">
                $4
              </span>
              <span className="text-sm text-[#57554E]">
                / active employee / month
              </span>
            </div>

            <p className="text-sm text-[#57554E] leading-relaxed">
              Everything included: 3-pillar pay bands, atomic Excel
              import/export, AI drift copilot, and unlimited audit trail
              retention.
            </p>

            <div className="flex flex-col gap-2 pt-1">
              <Link
                href="/sign-in"
                className="w-full text-center py-2.5 px-4 rounded-md bg-[#141413] text-[#F7F6F2] text-sm font-medium hover:bg-[#2C2C2A] transition-colors"
              >
                Start 14-day free trial
              </Link>
              <a
                href="#ai-intelligence"
                className="w-full text-center py-2.5 px-4 rounded-md bg-[#FAF9F6] border border-[#D8D5CD] text-[#141413] text-sm font-medium hover:bg-[#EFECE4] transition-colors"
              >
                Inspect live demo workspace
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4E2DC] bg-[#F7F6F2]">
        <div className="max-w-[1280px] mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#57554E]">
          <span>ACME Pay · Global Compensation Infrastructure</span>
          <div className="flex items-center gap-6">
            <Link
              href="/sign-in"
              className="hover:text-[#141413] transition-colors"
            >
              HR Manager Sign In
            </Link>
            <a
              href="#ai-intelligence"
              className="text-[#141413] font-medium hover:underline"
            >
              Live Workspace
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
