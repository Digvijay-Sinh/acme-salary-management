"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

type ScenarioKey = "drift" | "cost" | "median";

interface BarItem {
  label: string;
  value: string;
  width: string;
  fillClass: string;
  valueClass?: string;
}

interface AiScenario {
  prompt: string;
  title: string;
  metric: string;
  metricClass: string;
  summary: string;
  bars: BarItem[];
}

const AI_SCENARIOS: Record<ScenarioKey, AiScenario> = {
  drift: {
    prompt: "“Which teams drifted below band this quarter?”",
    title: "Q4 Pay Drift Analysis · Tech (India · P3)",
    metric: "+$64,200 / yr to align",
    metricClass:
      "font-[family-name:var(--font-marketing-mono)] text-xs px-2.5 py-1 rounded bg-[#FEE4E2] text-[#B42318]",
    summary:
      "14 Senior Engineers in India sit 11.2% below the localized Q4 Tech P3 band ($35,000–$45,000) following the 0.34× multiplier update.",
    bars: [
      {
        label: "United States (1.00×)",
        value: "$158,394 avg",
        width: "100%",
        fillClass: "bg-[#141413]",
      },
      {
        label: "Germany (0.82×)",
        value: "$91,939 avg",
        width: "58%",
        fillClass: "bg-[#141413]",
      },
      {
        label: "India (0.34×)",
        value: "$34,542 avg (14 below band)",
        width: "24%",
        fillClass: "bg-[#B42318]",
        valueClass: "text-[#B42318]",
      },
    ],
  },
  cost: {
    prompt: "“What does it cost to bring 314 outliers to band min?”",
    title: "Global Band Floor Alignment · All 314 Outliers",
    metric: "+$418,900 / yr (+0.05%)",
    metricClass:
      "font-[family-name:var(--font-marketing-mono)] text-xs px-2.5 py-1 rounded bg-[#E7F6EE] text-[#0E7A4B]",
    summary:
      "Bringing all 314 below-band employees to their localized band minimum adds 0.05% to total yearly pay cost ($821.5M → $821.9M).",
    bars: [
      {
        label: "India (176 below band)",
        value: "+$184,200 to align",
        width: "82%",
        fillClass: "bg-[#141413]",
      },
      {
        label: "United States (42 below band)",
        value: "+$142,000 to align",
        width: "64%",
        fillClass: "bg-[#141413]",
      },
      {
        label: "Germany & UK (96 below band)",
        value: "+$92,700 to align",
        width: "42%",
        fillClass: "bg-[#0E7A4B]",
      },
    ],
  },
  median: {
    prompt: "“Compare median Tech P3 pay across US, DE, and IN”",
    title: "Median Tech P3 Total Pay · Cross-Country",
    metric: "3 markets compared",
    metricClass:
      "font-[family-name:var(--font-marketing-mono)] text-xs px-2.5 py-1 rounded bg-[#EFECE4] text-[#141413]",
    summary:
      "Localized medians track within 3% of target multipliers across Engineering & Tech P3 cohorts.",
    bars: [
      {
        label: "United States (P3 Median)",
        value: "$148,000 USD",
        width: "100%",
        fillClass: "bg-[#141413]",
      },
      {
        label: "Germany (P3 Median)",
        value: "$88,500 USD",
        width: "60%",
        fillClass: "bg-[#141413]",
      },
      {
        label: "India (P3 Median)",
        value: "$39,800 USD",
        width: "27%",
        fillClass: "bg-[#141413]",
      },
    ],
  },
};

export function AiCopilotSection() {
  const [activeKey, setActiveKey] = useState<ScenarioKey>("drift");
  const active = AI_SCENARIOS[activeKey];

  return (
    <section
      id="ai-intelligence"
      aria-label="AI compensation intelligence"
      className="border-b border-[#E4E2DC] bg-white"
    >
      <div className="max-w-[1280px] mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5 flex flex-col gap-5">
          <span className="font-[family-name:var(--font-marketing-mono)] text-xs uppercase tracking-[0.12em] text-[#57554E]">
            AI Compensation Copilot
          </span>
          <h2 className="font-[family-name:var(--font-marketing-serif)] text-3xl sm:text-[38px] leading-[1.1] tracking-[-0.02em] text-[#141413]">
            Ask a question. Get an audit-verified answer.
          </h2>
          <p className="text-sm text-[#57554E] leading-relaxed">
            No pivot tables. Ask plain-English questions across 10,000 employees
            and immediately see band outliers, country medians, and the exact
            budget to fix pay drift.
          </p>

          <div
            className="flex flex-col gap-2"
            role="tablist"
            aria-label="Sample AI compensation queries"
          >
            {(Object.keys(AI_SCENARIOS) as ScenarioKey[]).map((key) => {
              const isSelected = key === activeKey;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveKey(key)}
                  className={
                    isSelected
                      ? "text-left px-4 py-3 rounded-lg bg-[#141413] text-[#F7F6F2] text-xs font-medium flex items-center justify-between gap-2 transition-colors"
                      : "text-left px-4 py-3 rounded-lg bg-[#F7F6F2] border border-[#E4E2DC] text-[#141413] hover:bg-[#EFECE4] text-xs font-medium flex items-center justify-between gap-2 transition-colors"
                  }
                >
                  <span>{AI_SCENARIOS[key].prompt}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl bg-[#FAF9F6] border border-[#D8D5CD] p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E2DC]">
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full bg-[#0E7A4B]"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-[#141413]">
                {active.title}
              </span>
            </div>
            <span className={active.metricClass}>{active.metric}</span>
          </div>

          <p className="text-sm text-[#3F3E39] leading-relaxed">
            {active.summary}
          </p>

          <div className="flex flex-col gap-3 pt-1 font-[family-name:var(--font-marketing-mono)] text-xs">
            {active.bars.map((bar) => (
              <div key={bar.label}>
                <div className="flex justify-between text-[#57554E] mb-1">
                  <span>{bar.label}</span>
                  <span
                    className={`font-medium ${bar.valueClass ?? "text-[#141413]"}`}
                  >
                    {bar.value}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#E4E2DC]">
                  <div
                    className={`h-full rounded-full ${bar.fillClass} transition-all duration-200`}
                    style={{ width: bar.width }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
