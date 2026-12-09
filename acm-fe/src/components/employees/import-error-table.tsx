"use client";

import type { ImportRowError } from "@/services/employees.service";

export interface ImportErrorTableProps {
  errors: ImportRowError[];
}

export function ImportErrorTable({ errors }: ImportErrorTableProps) {
  const uniqueRowCount = new Set(errors.map((err) => err.rowNumber)).size;

  return (
    <div
      role="alert"
      className="flex flex-col gap-unit-2 rounded-inner border border-orange/30 bg-orange/14 p-unit-3"
    >
      <p className="text-xs font-medium text-orange-ink dark:text-orange tabular-nums">
        0 rows imported — {uniqueRowCount}{" "}
        {uniqueRowCount === 1 ? "row needs" : "rows need"} attention:
      </p>
      <div className="max-h-52 overflow-y-auto rounded-control border border-border bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-surface-2 text-text-2">
            <tr>
              <th className="px-unit-2 py-unit-1 font-medium">Row</th>
              <th className="px-unit-2 py-unit-1 font-medium">Field</th>
              <th className="px-unit-2 py-unit-1 font-medium">Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {errors.map((err, idx) => (
              <tr
                key={`${err.rowNumber}-${err.field}-${idx}`}
                className="text-text"
              >
                <td className="px-unit-2 py-unit-1 font-medium tabular-nums">
                  Row {err.rowNumber}
                </td>
                <td className="px-unit-2 py-unit-1 text-text-2">{err.field}</td>
                <td className="px-unit-2 py-unit-1">{err.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
