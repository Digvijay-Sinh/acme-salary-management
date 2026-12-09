import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_DIRECTORY_QUERY } from "./employee-directory-query";
import {
  employeeExcelService,
  triggerBlobDownload,
} from "./employee-excel.service";

const mockApiFetch = vi.fn();
const mockApiFetchBlob = vi.fn();

vi.mock("@/lib/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-client")>();
  return {
    ...actual,
    apiFetch: (...args: unknown[]) => mockApiFetch(...args),
    apiFetchBlob: (...args: unknown[]) => mockApiFetchBlob(...args),
  };
});

describe("employee-excel.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("downloadImportTemplate fetches template blob with fallback filename", async () => {
    const blob = new Blob(["tpl"]);
    mockApiFetchBlob.mockResolvedValue({ blob, filename: null });

    const result = await employeeExcelService.downloadImportTemplate();

    expect(mockApiFetchBlob).toHaveBeenCalledWith(
      "/employees/import/template",
      { method: "GET" }
    );
    expect(result).toEqual({
      blob,
      filename: "acme-employees-import-template.xlsx",
    });
  });

  it("bulkImport posts multipart FormData to /employees/import", async () => {
    mockApiFetch.mockResolvedValue({ importedCount: 3 });
    const file = new File(["bytes"], "batch.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const result = await employeeExcelService.bulkImport(file);

    expect(result).toEqual({ importedCount: 3 });
    expect(mockApiFetch).toHaveBeenCalledWith(
      "/employees/import",
      expect.objectContaining({
        method: "POST",
        body: expect.any(FormData),
      })
    );
  });

  it("exportExcel forwards directory query params and scope", async () => {
    const blob = new Blob(["exp"]);
    mockApiFetchBlob.mockResolvedValue({
      blob,
      filename: "acme-employees-filtered-2026-12-08.xlsx",
    });

    const result = await employeeExcelService.exportExcel("filtered", {
      ...DEFAULT_DIRECTORY_QUERY,
      country: "India",
      band: "within",
    });

    expect(mockApiFetchBlob).toHaveBeenCalledWith(
      expect.stringContaining("/employees/export?country=India"),
      { method: "GET" }
    );
    expect(mockApiFetchBlob).toHaveBeenCalledWith(
      expect.stringContaining("scope=filtered"),
      { method: "GET" }
    );
    expect(result.filename).toBe("acme-employees-filtered-2026-12-08.xlsx");
  });

  it("triggerBlobDownload creates and revokes object URL", () => {
    const createObjectURL = vi.fn(() => "blob:mock-url");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    const blob = new Blob(["data"]);
    triggerBlobDownload(blob, "test.xlsx");

    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");

    clickSpy.mockRestore();
    vi.unstubAllGlobals();
  });
});
