import { apiFetch, apiFetchBlob } from "@/lib/api-client";
import { buildDirectoryApiQueryString } from "./employee-directory-query";
import type {
  BulkImportResult,
  EmployeeDirectoryQuery,
  ExportEmployeesScope,
} from "./employee.types";

export const employeeExcelService = {
  async downloadImportTemplate(): Promise<{ blob: Blob; filename: string }> {
    const { blob, filename } = await apiFetchBlob("/employees/import/template", {
      method: "GET",
    });
    return {
      blob,
      filename: filename ?? "acme-employees-import-template.xlsx",
    };
  },

  async bulkImport(file: File): Promise<BulkImportResult> {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch<BulkImportResult>("/employees/import", {
      method: "POST",
      body: formData,
    });
  },

  async exportExcel(
    scope: ExportEmployeesScope,
    query: EmployeeDirectoryQuery
  ): Promise<{ blob: Blob; filename: string }> {
    const baseQs = buildDirectoryApiQueryString(query);
    const separator = baseQs ? "&" : "?";
    const { blob, filename } = await apiFetchBlob(
      `/employees/export${baseQs}${separator}scope=${encodeURIComponent(scope)}`,
      { method: "GET" }
    );
    return {
      blob,
      filename:
        filename ??
        (scope === "all"
          ? "acme-employees-all.xlsx"
          : "acme-employees-filtered.xlsx"),
    };
  },
};

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
