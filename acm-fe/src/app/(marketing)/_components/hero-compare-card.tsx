"use client";

import { useState } from "react";
import { History } from "lucide-react";

type CompareMode = "after" | "before";

const VALIDATED_METRICS = [
  { label: "Base salary", value: "$41,200" },
  { label: "Band range", value: "$35k–$45k" },
  { label: "Multiplier", value: "IN · 0.34×" },
] as const;

const EXCEL_ERRORS = [
  { row: "142", empId: "ACM-4821", value: "-$4,200", reason: "Negative salary" },
  { row: "891", empId: "ACM-1094", value: "Duplicate", reason: "ID already exists" },
  { row: "1,408", empId: "ACM-9042", value: "#REF!", reason: "Invalid currency" },
] as const;

export function HeroCompareCard() {
  const [mode, setMode] = useState<CompareMode>("after");

  return (
    <div className="lg:col-span-6 bg-white border border-[#D8D5CD] rounded-xl shadow-[0_8px_30px_rgba(20,20,19,0.06)] overflow-hidden">
      <div className="px-5 py-3.5 bg-[#FAF9F6] border-b border-[#E4E2DC] flex flex-wrap items-center justify-between gap-3">
        <span className="font-[family-name:var(--font-marketing-mono)] text-xs text-[#57554E]">
          Q4_Global_Comp_Final_v9.xlsx
        </span>
        <div
          role="tablist"
          aria-label="Compare spreadsheet vs ACME Pay"
          className="inline-flex rounded-md bg-[#EFECE4] p-0.5 border border-[#E4E2DC]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "after"}
            onClick={() => setMode("after")}
            className={
              mode === "after"
                ? "px-3 py-1 rounded text-xs font-medium bg-white text-[#141413] shadow-sm transition-colors"
                : "px-3 py-1 rounded text-xs font-medium text-[#57554E] hover:text-[#141413] transition-colors"
            }
          >
            ACME Pay (Validated)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "before"}
            onClick={() => setMode("before")}
            className={
              mode === "before"
                ? "px-3 py-1 rounded text-xs font-medium bg-white text-[#141413] shadow-sm transition-colors"
                : "px-3 py-1 rounded text-xs font-medium text-[#57554E] hover:text-[#141413] transition-colors"
            }
          >
            Excel (Broken)
          </button>
        </div>
      </div>

      {mode === "after" ? (
        <div className="p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFECE4]">
            <div>
              <div className="text-xs font-[family-name:var(--font-marketing-mono)] text-[#0E7A4B]">
                VALIDATED · 10,000 ROWS READY
              </div>
              <div className="text-sm font-semibold text-[#141413] mt-0.5">
                Priya Nair · ACM-4821
              </div>
            </div>
            <span className="px-2.5 py-1 rounded bg-[#E7F6EE] text-[#0E7A4B] font-[family-name:var(--font-marketing-mono)] text-xs">
              Within P3 India Band
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 font-[family-name:var(--font-marketing-mono)] text-xs">
            {VALIDATED_METRICS.map((metric) => (
              <div
                key={metric.label}
                className="p-3 rounded-lg bg-[#FAF9F6] border border-[#E4E2DC]"
              >
                <div className="text-[#57554E]">{metric.label}</div>
                <div className="text-sm font-medium text-[#141413] mt-1 tabular-nums">
                  {metric.value}
                </div>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-lg bg-[#F7F6F2] border border-[#E4E2DC] flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#0E7A4B]" aria-hidden="true" />
              <span className="text-[#141413] font-medium">Audit #AUD-1018</span>
              <span className="text-[#57554E] font-[family-name:var(--font-marketing-mono)]">
                $36,400 → $41,200
              </span>
            </div>
            <span className="font-[family-name:var(--font-marketing-mono)] text-[#57554E]">
              Maya Lin · Today
            </span>
          </div>
        </div>
      ) : (
        <div className="p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFECE4]">
            <div>
              <div className="text-xs font-[family-name:var(--font-marketing-mono)] text-[#B42318]">
                3 BLOCKING ERRORS · IMPORT HALTED
              </div>
              <div className="text-sm font-semibold text-[#141413] mt-0.5">
                Nothing imported until fixed once
              </div>
            </div>
            <span className="px-2.5 py-1 rounded bg-[#FEE4E2] text-[#B42318] font-[family-name:var(--font-marketing-mono)] text-xs">
              Atomic guard
            </span>
          </div>

          <div className="border border-[#E4E2DC] rounded-lg overflow-hidden font-[family-name:var(--font-marketing-mono)] text-xs">
            <div className="grid grid-cols-12 bg-[#FAF9F6] border-b border-[#E4E2DC] px-3 py-2 text-[#57554E]">
              <span className="col-span-2">Row</span>
              <span className="col-span-3">Emp ID</span>
              <span className="col-span-3">Value</span>
              <span className="col-span-4">Reason</span>
            </div>
            {EXCEL_ERRORS.map((err, idx) => (
              <div
                key={err.row}
                className={`grid grid-cols-12 px-3 py-2.5 bg-[#FEF3F2] text-[#B42318] ${
                  idx < EXCEL_ERRORS.length - 1
                    ? "border-b border-[#EFECE4]"
                    : ""
                }`}
              >
                <span className="col-span-2">{err.row}</span>
                <span className="col-span-3">{err.empId}</span>
                <span className="col-span-3">{err.value}</span>
                <span className="col-span-4">{err.reason}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
