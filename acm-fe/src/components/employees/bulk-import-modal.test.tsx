import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-client";
import { BulkImportModal } from "./bulk-import-modal";

const mockDownloadTemplate = vi.fn();
const mockBulkImport = vi.fn();
const mockTriggerBlobDownload = vi.fn();

vi.mock("@/services/employees.service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/services/employees.service")>();
  return {
    ...actual,
    employeeExcelService: {
      ...actual.employeeExcelService,
      downloadImportTemplate: (...args: unknown[]) =>
        mockDownloadTemplate(...args),
      bulkImport: (...args: unknown[]) => mockBulkImport(...args),
    },
    triggerBlobDownload: (...args: unknown[]) =>
      mockTriggerBlobDownload(...args),
  };
});

describe("BulkImportModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("downloads the official .xlsx template when clicking Download .xlsx template", async () => {
    const user = userEvent.setup();
    const blob = new Blob(["xlsx-bytes"]);
    mockDownloadTemplate.mockResolvedValue({
      blob,
      filename: "acme-employees-import-template.xlsx",
    });

    render(
      <BulkImportModal
        open={true}
        onOpenChange={vi.fn()}
        onImportSuccess={vi.fn()}
      />
    );

    await user.click(
      screen.getByRole("button", { name: "Download .xlsx template" })
    );

    await waitFor(() => {
      expect(mockDownloadTemplate).toHaveBeenCalledTimes(1);
      expect(mockTriggerBlobDownload).toHaveBeenCalledWith(
        blob,
        "acme-employees-import-template.xlsx"
      );
    });
  });

  it("displays row-level error table on validation failure and succeeds on re-upload", async () => {
    const user = userEvent.setup();
    const onImportSuccess = vi.fn();

    mockBulkImport.mockRejectedValueOnce(
      new ApiError(400, "0 rows imported", "IMPORT_VALIDATION_FAILED", [
        {
          rowNumber: 14,
          field: "employeeCode",
          reason: "Duplicate employee ID (ACM-4821 already exists)",
        },
        {
          rowNumber: 29,
          field: "basePay",
          reason: "Base salary cannot be negative (-45000)",
        },
      ])
    );

    render(
      <BulkImportModal
        open={true}
        onOpenChange={vi.fn()}
        onImportSuccess={onImportSuccess}
      />
    );

    const fileInput = screen.getByLabelText("Choose .xlsx file");
    const badFile = new File(["bad"], "employees-bad.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    await user.upload(fileInput, badFile);

    expect(
      await screen.findByText(/0 rows imported — 2 rows need attention:/)
    ).toBeInTheDocument();
    expect(screen.getByText("Row 14")).toBeInTheDocument();
    expect(screen.getByText("employeeCode")).toBeInTheDocument();
    expect(
      screen.getByText("Duplicate employee ID (ACM-4821 already exists)")
    ).toBeInTheDocument();
    expect(screen.getByText("Row 29")).toBeInTheDocument();
    expect(onImportSuccess).not.toHaveBeenCalled();

    mockBulkImport.mockResolvedValueOnce({ importedCount: 5 });
    const goodFile = new File(["good"], "employees-fixed.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    await user.upload(fileInput, goodFile);

    expect(
      await screen.findByText("5 employees imported successfully.")
    ).toBeInTheDocument();
    expect(onImportSuccess).toHaveBeenCalledWith(5);
  });
});
