"use client";

import { Pencil, Trash2 } from "lucide-react";
import { type DataTableColumn } from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { type Location } from "@/services/locations.service";
import { computeLocalPayBand } from "@/services/pay-band-engine";
import { formatBandCurrency, type PayBand } from "@/services/pay-bands.service";

interface BuildPayBandColumnsParams {
  selectedLocation: Location | null;
  onEdit: (payBand: PayBand) => void;
  onDelete: (payBand: PayBand) => void;
}

function localizedCell(
  row: PayBand,
  location: Location,
  field: "localMin" | "localMid" | "localMax"
) {
  const local = computeLocalPayBand(row, {
    payMultiplier: location.payMultiplier,
    usdExchangeRate: location.currency.usdExchangeRate,
  });
  return (
    <span className="font-medium tabular-nums text-text">
      {formatBandCurrency(local[field], location.currency.symbol)}
    </span>
  );
}

export function buildPayBandColumns({
  selectedLocation,
  onEdit,
  onDelete,
}: BuildPayBandColumnsParams): DataTableColumn<PayBand>[] {
  const localColumns: DataTableColumn<PayBand>[] = selectedLocation
    ? [
        {
          key: "localMin",
          header: `Local min (${selectedLocation.currency.code})`,
          cell: (row) => localizedCell(row, selectedLocation, "localMin"),
        },
        {
          key: "localMid",
          header: `Local mid (${selectedLocation.currency.code})`,
          cell: (row) => localizedCell(row, selectedLocation, "localMid"),
        },
        {
          key: "localMax",
          header: `Local max (${selectedLocation.currency.code})`,
          cell: (row) => localizedCell(row, selectedLocation, "localMax"),
        },
      ]
    : [];

  return [
    {
      key: "orgLevel",
      header: "Org level",
      className: "w-44",
      cell: (row) => (
        <div className="flex items-center gap-unit-2">
          <span className="inline-flex items-center rounded-pill border border-border-subtle bg-surface-2 px-unit-2 py-unit-0.5 text-xs font-medium text-text">
            {row.orgLevel.code}
          </span>
          <span className="text-xs text-text-2">{row.orgLevel.name}</span>
        </div>
      ),
    },
    {
      key: "jobGroup",
      header: "Job group",
      className: "w-44",
      cell: (row) => (
        <div className="flex items-center gap-unit-2">
          <span className="inline-flex items-center rounded-pill border border-border-subtle bg-surface-2 px-unit-2 py-unit-0.5 text-xs font-medium text-text">
            {row.jobGroup.code}
          </span>
          <span className="text-xs text-text-2">{row.jobGroup.name}</span>
        </div>
      ),
    },
    {
      key: "usdRange",
      header: "USD base range",
      cell: (row) => (
        <span className="text-xs tabular-nums text-text-2">
          {formatBandCurrency(row.minBasePayUsd, "$")} ·{" "}
          {formatBandCurrency(row.midBasePayUsd, "$")} ·{" "}
          {formatBandCurrency(row.maxBasePayUsd, "$")}
        </span>
      ),
    },
    ...localColumns,
    {
      key: "actions",
      header: "Actions",
      align: "right",
      className: "w-36",
      cell: (row) => (
        <div className="inline-flex items-center justify-end gap-unit-1">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            aria-label={`Edit ${row.orgLevel.code} ${row.jobGroup.code}`}
            onClick={() => onEdit(row)}
          >
            <Pencil aria-hidden="true" />
            <span>Edit</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            aria-label={`Delete ${row.orgLevel.code} ${row.jobGroup.code}`}
            onClick={() => onDelete(row)}
            className="text-orange-ink hover:bg-orange/14 hover:text-orange-ink dark:text-orange"
          >
            <Trash2 aria-hidden="true" />
            <span>Delete</span>
          </Button>
        </div>
      ),
    },
  ];
}
