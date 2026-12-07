"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Typography } from "@/components/shared/typography";
import { cn } from "cn";
import { JobGroupsTab } from "./job-groups-tab";
import { LocationsTab } from "./locations-tab";
import { OrgLevelsTab } from "./org-levels-tab";
import { PayBandsSummary } from "./pay-bands-summary";
import { PayBandsTab as PayBandsPanel } from "./pay-bands-tab";
import {
  type PayBandsInitialData,
  type PayBandsTab,
  usePayBandsData,
} from "./use-pay-bands-data";

export type { PayBandsTab };

const TABS: Array<{ id: PayBandsTab; label: string }> = [
  { id: "pay-bands", label: "Pay bands" },
  { id: "org-levels", label: "Org levels" },
  { id: "job-groups", label: "Job groups" },
  { id: "locations", label: "Locations" },
];

function parseTab(rawTab: string | null): PayBandsTab {
  if (
    rawTab === "pay-bands" ||
    rawTab === "job-groups" ||
    rawTab === "locations"
  ) {
    return rawTab;
  }
  return "org-levels";
}

export interface PayBandsWorkspaceProps {
  initialData?: PayBandsInitialData;
}

export function PayBandsWorkspace({ initialData }: PayBandsWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const activeTab = parseTab(searchParams.get("tab"));
  const urlSearch = searchParams.get("search") ?? "";
  const orgLevelFilter = searchParams.get("orgLevelId") ?? "";
  const jobGroupFilter = searchParams.get("jobGroupId") ?? "";

  const [prevUrlSearch, setPrevUrlSearch] = React.useState<string>(urlSearch);
  const [searchInput, setSearchInput] = React.useState<string>(urlSearch);
  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  const {
    payBandsState,
    orgLevelsState,
    jobGroupsState,
    locationsState,
    currencies,
    refreshPayBands,
    refreshOrgLevels,
    refreshJobGroups,
    refreshLocations,
  } = usePayBandsData(
    activeTab,
    urlSearch,
    orgLevelFilter,
    jobGroupFilter,
    initialData
  );

  function updateUrlParams(
    nextTab: PayBandsTab,
    nextSearch: string,
    nextOrgLevelId = "",
    nextJobGroupId = ""
  ) {
    const params = new URLSearchParams();
    params.set("tab", nextTab);
    if (nextSearch.trim()) {
      params.set("search", nextSearch);
    }
    if (nextTab === "pay-bands" && nextOrgLevelId) {
      params.set("orgLevelId", nextOrgLevelId);
    }
    if (nextTab === "pay-bands" && nextJobGroupId) {
      params.set("jobGroupId", nextJobGroupId);
    }
    router.replace(`/pay-bands?${params.toString()}`);
  }

  function handleTabChange(nextTab: PayBandsTab) {
    setSearchInput("");
    updateUrlParams(nextTab, "");
  }

  function handleSearchChange(nextSearch: string) {
    setSearchInput(nextSearch);
    updateUrlParams(activeTab, nextSearch, orgLevelFilter, jobGroupFilter);
  }

  return (
    <div className="flex flex-col gap-unit-5">
      <div className="flex flex-col gap-unit-1">
        <Typography as="h1" variant="lg">
          Pay bands &amp; compensation masters
        </Typography>
        <Typography as="p" variant="xs" tone="secondary">
          Manage pay scales, organizational levels, job groups, and country multipliers.
        </Typography>
      </div>

      <PayBandsSummary
        payBandsCount={payBandsState.totalCount}
        orgLevelsCount={orgLevelsState.totalCount}
        jobGroupsCount={jobGroupsState.totalCount}
        locationsCount={locationsState.totalCount}
      />

      <div className="flex flex-col gap-unit-4">
        <div
          role="tablist"
          aria-label="Compensation master categories"
          className="inline-flex w-fit flex-wrap items-center gap-unit-1 rounded-inner border border-border-subtle bg-surface-2 p-unit-1"
        >
          {TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`panel-${tab.id}`}
                onClick={() => handleTabChange(tab.id)}
                className={cn(
                  "rounded-control px-unit-3 py-unit-1.5 text-xs font-medium bento-transition focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2",
                  isSelected
                    ? "bg-yellow text-on-yellow"
                    : "text-text-2 hover:bg-surface-3 hover:text-text"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "pay-bands" && (
          <div
            role="tabpanel"
            id="panel-pay-bands"
            aria-labelledby="tab-pay-bands"
          >
            <PayBandsPanel
              payBands={payBandsState.items}
              orgLevels={orgLevelsState.items}
              jobGroups={jobGroupsState.items}
              locations={locationsState.items}
              loading={payBandsState.loading}
              error={payBandsState.error}
              searchValue={searchInput}
              onSearchChange={handleSearchChange}
              orgLevelFilter={orgLevelFilter}
              onOrgLevelFilterChange={(val) =>
                updateUrlParams(activeTab, searchInput, val, jobGroupFilter)
              }
              jobGroupFilter={jobGroupFilter}
              onJobGroupFilterChange={(val) =>
                updateUrlParams(activeTab, searchInput, orgLevelFilter, val)
              }
              onRefresh={refreshPayBands}
            />
          </div>
        )}

        {activeTab === "org-levels" && (
          <div
            role="tabpanel"
            id="panel-org-levels"
            aria-labelledby="tab-org-levels"
          >
            <OrgLevelsTab
              orgLevels={orgLevelsState.items}
              loading={orgLevelsState.loading}
              error={orgLevelsState.error}
              searchValue={searchInput}
              onSearchChange={handleSearchChange}
              onRefresh={refreshOrgLevels}
            />
          </div>
        )}

        {activeTab === "job-groups" && (
          <div
            role="tabpanel"
            id="panel-job-groups"
            aria-labelledby="tab-job-groups"
          >
            <JobGroupsTab
              jobGroups={jobGroupsState.items}
              loading={jobGroupsState.loading}
              error={jobGroupsState.error}
              searchValue={searchInput}
              onSearchChange={handleSearchChange}
              onRefresh={refreshJobGroups}
            />
          </div>
        )}

        {activeTab === "locations" && (
          <div
            role="tabpanel"
            id="panel-locations"
            aria-labelledby="tab-locations"
          >
            <LocationsTab
              locations={locationsState.items}
              currencies={currencies}
              loading={locationsState.loading}
              error={locationsState.error}
              searchValue={searchInput}
              onSearchChange={handleSearchChange}
              onRefresh={refreshLocations}
            />
          </div>
        )}
      </div>
    </div>
  );
}
