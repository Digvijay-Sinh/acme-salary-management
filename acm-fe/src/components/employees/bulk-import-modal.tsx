"use client";

import * as React from "react";
import { CheckCircle2, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import {
  employeeExcelService,
  triggerBlobDownload,
  type ImportRowError,
} from "@/services/employees.service";
import { ImportErrorTable } from "./import-error-table";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

export interface BulkImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportSuccess: (importedCount: number) => void;
}

function isImportRowErrorArray(value: unknown): value is ImportRowError[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as ImportRowError).rowNumber === "number" &&
        typeof (item as ImportRowError).field === "string" &&
        typeof (item as ImportRowError).reason === "string"
    )
  );
}

export function BulkImportModal({
  open,
  onOpenChange,
  onImportSuccess,
}: BulkImportModalProps) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] =
    React.useState(false);
  const [selectedFileName, setSelectedFileName] = React.useState<string | null>(
    null
  );
  const [generalError, setGeneralError] = React.useState<string | null>(null);
  const [rowErrors, setRowErrors] = React.useState<ImportRowError[]>([]);
  const [importedCount, setImportedCount] = React.useState<number | null>(null);

  function resetFeedback() {
    setGeneralError(null);
    setRowErrors([]);
    setImportedCount(null);
  }

  function handleClose(nextOpen: boolean) {
    if (isUploading) return;
    if (!nextOpen) {
      resetFeedback();
      setSelectedFileName(null);
      setIsDragging(false);
    }
    onOpenChange(nextOpen);
  }

  async function processFile(file: File) {
    resetFeedback();
    setSelectedFileName(file.name);

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setGeneralError("Only .xlsx files are supported.");
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setGeneralError("File size exceeds the 10 MB limit.");
      return;
    }

    setIsUploading(true);
    try {
      const result = await employeeExcelService.bulkImport(file);
      setImportedCount(result.importedCount);
      onImportSuccess(result.importedCount);
    } catch (error) {
      if (error instanceof ApiError && isImportRowErrorArray(error.errors)) {
        setRowErrors(error.errors);
      } else {
        setGeneralError(
          getApiErrorMessage(error, "Unable to import employees from Excel.")
        );
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleDownloadTemplate() {
    setGeneralError(null);
    setIsDownloadingTemplate(true);
    try {
      const { blob, filename } =
        await employeeExcelService.downloadImportTemplate();
      triggerBlobDownload(blob, filename);
    } catch (error) {
      setGeneralError(
        getApiErrorMessage(error, "Unable to download .xlsx template.")
      );
    } finally {
      setIsDownloadingTemplate(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="max-w-lg"
        onClose={() => handleClose(false)}
        aria-labelledby="bulk-import-title"
      >
        <DialogHeader>
          <DialogTitle id="bulk-import-title">
            Bulk import from Excel
          </DialogTitle>
          <DialogDescription>
            Upload an .xlsx file using our template. If any row has an error,
            nothing is imported and you get the exact row numbers to fix.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-unit-3">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              if (!isUploading) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              if (isUploading) return;
              const dropped = event.dataTransfer.files?.[0];
              if (dropped) {
                void processFile(dropped);
              }
            }}
            className={cn(
              "flex flex-col items-center gap-unit-2 rounded-inner border border-dashed p-unit-4 text-center bento-transition",
              isDragging
                ? "border-purple bg-purple/10"
                : "border-border-strong bg-surface-2"
            )}
          >
            {isUploading ? (
              <Loader2
                className="size-6 animate-spin text-purple-ink dark:text-purple-soft"
                aria-hidden="true"
              />
            ) : (
              <FileSpreadsheet
                className="size-6 text-purple-ink dark:text-purple-soft"
                aria-hidden="true"
              />
            )}
            <p className="text-xs text-text">
              {isUploading
                ? `Validating and importing ${selectedFileName ?? "file"}...`
                : selectedFileName
                  ? `Selected: ${selectedFileName}`
                  : "Drop Excel file here or browse"}
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              aria-label="Choose .xlsx file"
              disabled={isUploading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  void processFile(file);
                }
              }}
              className="sr-only"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload aria-hidden="true" />
              <span>Choose .xlsx file</span>
            </Button>
          </div>

          {generalError && (
            <div
              role="alert"
              className="rounded-inner border border-orange/30 bg-orange/14 p-unit-3 text-xs text-orange-ink dark:text-orange"
            >
              {generalError}
            </div>
          )}

          {rowErrors.length > 0 && <ImportErrorTable errors={rowErrors} />}

          {importedCount !== null && (
            <div
              role="status"
              className="flex items-center gap-unit-2 rounded-inner border border-green/30 bg-green/14 p-unit-3 text-xs text-green-ink dark:text-green tabular-nums"
            >
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              <span>
                {importedCount}{" "}
                {importedCount === 1 ? "employee" : "employees"} imported
                successfully.
              </span>
            </div>
          )}
        </div>

        <DialogFooter className="mt-unit-4 sm:justify-between">
          <Button
            type="button"
            variant="link"
            size="sm"
            disabled={isDownloadingTemplate || isUploading}
            onClick={() => void handleDownloadTemplate()}
            className="px-0 text-purple-ink dark:text-purple-soft"
          >
            {isDownloadingTemplate
              ? "Downloading template..."
              : "Download .xlsx template"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUploading}
            onClick={() => handleClose(false)}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
