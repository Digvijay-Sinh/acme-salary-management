"use client";

import * as React from "react";
import { Plus, Search } from "lucide-react";
import { BentoCard } from "@/components/shared/bento-card";
import { DataTable } from "@/components/shared/data-table";
import { FormSelect } from "@/components/shared/form/form-select";
import { InlineAlert } from "@/components/shared/inline-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type JobGroup } from "@/services/job-groups.service";
import { type Location } from "@/services/locations.service";
import { type OrgLevel } from "@/services/org-levels.service";
import { type PayBand } from "@/services/pay-bands.service";
import { DeletePayBandDialog } from "./delete-pay-band-dialog";
import { PayBandFormDialog } from "./pay-band-form-dialog";
import { buildPayBandColumns } from "./pay-bands-columns";

export interface PayBandsTabProps {
  payBands: PayBand[];
  orgLevels: OrgLevel[];
  jobGroups: JobGroup[];
  locations: Location[];
  loading: boolean;
  error: string | null;
  searchValue: string;
  onSearchChange: (value: string) => void;
  orgLevelFilter: string;
  onOrgLevelFilterChange: (value: string) => void;
  jobGroupFilter: string;
  onJobGroupFilterChange: (value: string) => void;
  onRefresh: () => Promise<void> | void;
}

const ALL_VALUE = "__all__";
const USD_ONLY_VALUE = "__usd__";

export function PayBandsTab({
  payBands,
  orgLevels,
  jobGroups,
  locations,
  loading,
  error,
  searchValue,
  onSearchChange,
  orgLevelFilter,
  onOrgLevelFilterChange,
  jobGroupFilter,
  onJobGroupFilterChange,
  onRefresh,
}: PayBandsTabProps) {
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingPayBand, setEditingPayBand] = React.useState<PayBand | null>(
    null
  );
  const [deletingPayBand, setDeletingPayBand] = React.useState<PayBand | null>(
    null
  );
  const [previewLocationId, setPreviewLocationId] = React.useState<
    string | null
  >(null);

  const effectivePreviewLocationId =
    previewLocationId ?? locations[0]?.id ?? USD_ONLY_VALUE;

  const selectedLocation = React.useMemo(
    () =>
      locations.find((loc) => loc.id === effectivePreviewLocationId) ?? null,
    [locations, effectivePreviewLocationId]
  );

  const orgLevelOptions = React.useMemo(
    () => [
      { value: ALL_VALUE, label: "All org levels" },
      ...orgLevels.map((ol) => ({
        value: ol.id,
        label: `${ol.code} — ${ol.name}`,
      })),
    ],
    [orgLevels]
  );

  const jobGroupOptions = React.useMemo(
    () => [
      { value: ALL_VALUE, label: "All job groups" },
      ...jobGroups.map((jg) => ({
        value: jg.id,
        label: `${jg.code} — ${jg.name}`,
      })),
    ],
    [jobGroups]
  );

  const locationPreviewOptions = React.useMemo(
    () => [
      { value: USD_ONLY_VALUE, label: "USD benchmark only" },
      ...locations.map((loc) => ({
        value: loc.id,
        label: `${loc.country} (${loc.currency.code} · ${Math.round(loc.payMultiplier * 100)}%)`,
      })),
    ],
    [locations]
  );

  const columns = React.useMemo(
    () =>
      buildPayBandColumns({
        selectedLocation,
        onEdit: (payBand) => {
          setEditingPayBand(payBand);
          setFormOpen(true);
        },
        onDelete: setDeletingPayBand,
      }),
    [selectedLocation]
  );

  return (
    <BentoCard
      title="Pay scales"
      description="USD base pay ranges per org level and job group, with live local market preview."
      action={
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setEditingPayBand(null);
            setFormOpen(true);
          }}
        >
          <Plus aria-hidden="true" />
          <span>Add pay scale</span>
        </Button>
      }
      contentClassName="flex flex-col gap-unit-4"
    >
      <div className="grid grid-cols-1 gap-unit-3 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-unit-2.5 size-4 -translate-y-1/2 text-text-3"
          />
          <Input
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by org level or job group..."
            aria-label="Search pay scales"
            className="pl-unit-8"
          />
        </div>

        <div className="md:col-span-3">
          <FormSelect
            id="filter-org-level"
            aria-label="Filter by org level"
            value={orgLevelFilter || ALL_VALUE}
            onValueChange={(val) =>
              onOrgLevelFilterChange(val === ALL_VALUE ? "" : val)
            }
            options={orgLevelOptions}
          />
        </div>

        <div className="md:col-span-2">
          <FormSelect
            id="filter-job-group"
            aria-label="Filter by job group"
            value={jobGroupFilter || ALL_VALUE}
            onValueChange={(val) =>
              onJobGroupFilterChange(val === ALL_VALUE ? "" : val)
            }
            options={jobGroupOptions}
          />
        </div>

        <div className="md:col-span-3">
          <FormSelect
            id="preview-location"
            aria-label="Preview location"
            value={effectivePreviewLocationId}
            onValueChange={setPreviewLocationId}
            options={locationPreviewOptions}
          />
        </div>
      </div>

      {error && <InlineAlert message={error} />}

      {loading ? (
        <div
          role="status"
          className="rounded-inner border border-border-subtle bg-surface-2 px-unit-4 py-unit-6 text-center text-sm text-text-2"
        >
          Loading pay scales...
        </div>
      ) : (
        <DataTable<PayBand>
          columns={columns}
          data={payBands}
          getRowId={(row) => row.id}
          emptyMessage="No pay scales found."
        />
      )}

      <PayBandFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        payBand={editingPayBand}
        orgLevels={orgLevels}
        jobGroups={jobGroups}
        locations={locations}
        onSaved={onRefresh}
      />

      <DeletePayBandDialog
        open={Boolean(deletingPayBand)}
        onOpenChange={(open) => {
          if (!open) setDeletingPayBand(null);
        }}
        payBand={deletingPayBand}
        onDeleted={onRefresh}
      />
    </BentoCard>
  );
}
