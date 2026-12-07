"use client";

import * as React from "react";
import { Briefcase, Layers, MapPin } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { AccentTile, BentoCard } from "@/components/shared/bento-card";
import { Typography } from "@/components/shared/typography";
import { cn } from "cn";
import { JobGroupsTab } from "./job-groups-tab";
import { LocationsTab } from "./locations-tab";
import { OrgLevelsTab } from "./org-levels-tab";
import { type PayBandsTab, usePayBandsData } from "./use-pay-bands-data";

export type { PayBandsTab };

const TABS: Array<{ id: PayBandsTab; label: string }> = [
  { id: "org-levels", label: "Org levels" },
  { id: "job-groups", label: "Job groups" },
  { id: "locations", label: "Locations" },
];

function parseTab(rawTab: string | null): PayBandsTab {
  if (rawTab === "job-groups" || rawTab === "locations") {
    return rawTab;
  }
  return "org-levels";
}

export function PayBandsWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const activeTab = parseTab(searchParams.get("tab"));
  const urlSearch = searchParams.get("search") ?? "";

  const [prevUrlSearch, setPrevUrlSearch] = React.useState<string>(urlSearch);
  const [searchInput, setSearchInput] = React.useState<string>(urlSearch);
  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  const {
    orgLevelsState,
    jobGroupsState,
    locationsState,
    currencies,
    refreshOrgLevels,
    refreshJobGroups,
    refreshLocations,
  } = usePayBandsData(activeTab, urlSearch);

  function updateUrlParams(nextTab: PayBandsTab, nextSearch: string) {
    const params = new URLSearchParams();
    params.set("tab", nextTab);
    if (nextSearch.trim()) {
      params.set("search", nextSearch);
    }
    router.replace(`/pay-bands?${params.toString()}`);
  }

  function handleTabChange(nextTab: PayBandsTab) {
    setSearchInput("");
    updateUrlParams(nextTab, "");
  }

  function handleSearchChange(nextSearch: string) {
    setSearchInput(nextSearch);
    updateUrlParams(activeTab, nextSearch);
  }

  return (
    <div className="flex flex-col gap-unit-5">
      <div className="flex flex-col gap-unit-1">
        <Typography as="h1" variant="lg">
          Pay bands &amp; compensation masters
        </Typography>
        <Typography as="p" variant="xs" tone="secondary">
          Manage organizational levels, job groups, and country multipliers.
        </Typography>
      </div>

      <section
        aria-label="Compensation masters summary"
        className="grid grid-cols-1 gap-unit-4 md:grid-cols-12"
      >
        <BentoCard
          className="md:col-span-4"
          title="Org levels"
          description="Active career ranks"
          action={
            <AccentTile tone="purple">
              <Layers aria-hidden="true" />
            </AccentTile>
          }
        >
          <Typography
            as="p"
            variant="stat"
            tabular
            data-testid="org-levels-count"
          >
            {orgLevelsState.totalCount ?? 0}
          </Typography>
        </BentoCard>

        <BentoCard
          className="md:col-span-4"
          title="Job groups"
          description="Function & role families"
          action={
            <AccentTile tone="green">
              <Briefcase aria-hidden="true" />
            </AccentTile>
          }
        >
          <Typography
            as="p"
            variant="stat"
            tabular
            data-testid="job-groups-count"
          >
            {jobGroupsState.totalCount ?? 0}
          </Typography>
        </BentoCard>

        <BentoCard
          className="md:col-span-4"
          title="Locations"
          description="Countries & pay multipliers"
          action={
            <AccentTile tone="orange">
              <MapPin aria-hidden="true" />
            </AccentTile>
          }
        >
          <Typography
            as="p"
            variant="stat"
            tabular
            data-testid="locations-count"
          >
            {locationsState.totalCount ?? 0}
          </Typography>
        </BentoCard>
      </section>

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
