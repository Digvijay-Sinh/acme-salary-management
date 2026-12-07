"use client";

import * as React from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { BentoCard } from "@/components/shared/bento-card";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { InlineAlert } from "@/components/shared/inline-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type Currency } from "@/services/currencies.service";
import { type Location } from "@/services/locations.service";
import { DeleteLocationDialog } from "./delete-location-dialog";
import { LocationFormDialog } from "./location-form-dialog";

export interface LocationsTabProps {
  locations: Location[];
  currencies: Currency[];
  loading: boolean;
  error: string | null;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onRefresh: () => Promise<void> | void;
}

export function LocationsTab({
  locations,
  currencies,
  loading,
  error,
  searchValue,
  onSearchChange,
  onRefresh,
}: LocationsTabProps) {
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingLocation, setEditingLocation] = React.useState<Location | null>(null);
  const [deletingLocation, setDeletingLocation] = React.useState<Location | null>(null);

  function handleOpenCreate() {
    setEditingLocation(null);
    setFormOpen(true);
  }

  function handleOpenEdit(location: Location) {
    setEditingLocation(location);
    setFormOpen(true);
  }

  const columns: DataTableColumn<Location>[] = [
    {
      key: "country",
      header: "Country",
      cell: (row) => <span className="font-medium text-text">{row.country}</span>,
    },
    {
      key: "payMultiplier",
      header: "Pay multiplier",
      className: "w-36",
      cell: (row) => (
        <span className="font-medium tabular-nums text-text">
          {row.payMultiplier.toFixed(4)}
        </span>
      ),
    },
    {
      key: "currency",
      header: "Currency",
      cell: (row) => (
        <div className="flex items-center gap-unit-2">
          <span className="inline-flex items-center rounded-pill border border-border-subtle bg-surface-2 px-unit-2 py-0.5 text-xs font-medium text-text">
            {row.currency.code} ({row.currency.symbol})
          </span>
          <span className="text-xs text-text-2">{row.currency.name}</span>
        </div>
      ),
    },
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
            aria-label={`Edit ${row.country}`}
            onClick={() => handleOpenEdit(row)}
          >
            <Pencil aria-hidden="true" />
            <span>Edit</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            aria-label={`Delete ${row.country}`}
            onClick={() => setDeletingLocation(row)}
            className="text-orange-ink hover:bg-orange/14 hover:text-orange-ink dark:text-orange"
          >
            <Trash2 aria-hidden="true" />
            <span>Delete</span>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <BentoCard
      title="Locations"
      description="Country pay multipliers and local currency links."
      action={
        <Button type="button" size="sm" onClick={handleOpenCreate}>
          <Plus aria-hidden="true" />
          <span>Add location</span>
        </Button>
      }
      contentClassName="flex flex-col gap-unit-4"
    >
      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute top-1/2 left-unit-3 size-4 -translate-y-1/2 text-text-3"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Search locations"
          placeholder="Search by country or currency code..."
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-unit-8"
        />
      </div>

      {error && <InlineAlert message={error} />}

      {loading ? (
        <div className="py-unit-8 text-center text-xs text-text-2">
          Loading locations...
        </div>
      ) : (
        <DataTable
          data={locations}
          columns={columns}
          getRowId={(row) => row.id}
          emptyMessage={
            searchValue.trim()
              ? "No locations match your search."
              : "No locations found. Add one to get started."
          }
        />
      )}

      <LocationFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        location={editingLocation}
        currencies={currencies}
        onSaved={onRefresh}
      />

      <DeleteLocationDialog
        open={Boolean(deletingLocation)}
        onOpenChange={(open) => {
          if (!open) setDeletingLocation(null);
        }}
        location={deletingLocation}
        onDeleted={onRefresh}
      />
    </BentoCard>
  );
}
