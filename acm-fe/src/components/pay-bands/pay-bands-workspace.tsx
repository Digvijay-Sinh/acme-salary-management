"use client";

import * as React from "react";
import { Briefcase, Layers, MapPin } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AccentTile,
  BentoCard,
  InnerPanel,
} from "@/components/shared/bento-card";
import { Typography } from "@/components/shared/typography";
import { getApiErrorMessage } from "@/lib/api-client";
import { orgLevelsService, type OrgLevel } from "@/services/org-levels.service";
import { cn } from "cn";
import { OrgLevelsTab } from "./org-levels-tab";

export type PayBandsTab = "org-levels" | "job-groups" | "locations";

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

  const [orgLevels, setOrgLevels] = React.useState<OrgLevel[]>([]);
  const [totalOrgLevelsCount, setTotalOrgLevelsCount] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadOrgLevels = React.useCallback(async (searchQuery: string) => {
    setLoading(true);
    setError(null);
    try {
      const trimmed = searchQuery.trim();
      const [filtered, all] = await Promise.all([
        orgLevelsService.list(trimmed),
        trimmed ? orgLevelsService.list() : Promise.resolve(null),
      ]);
      setOrgLevels(filtered);
      setTotalOrgLevelsCount(all ? all.length : filtered.length);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load org levels right now."));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (activeTab === "org-levels") {
      void loadOrgLevels(urlSearch);
    } else if (totalOrgLevelsCount === null) {
      orgLevelsService
        .list()
        .then((all) => setTotalOrgLevelsCount(all.length))
        .catch(() => {
          // Summary card falls back to 0 if initial count fetch fails on another tab
        });
    }
  }, [activeTab, loadOrgLevels, totalOrgLevelsCount, urlSearch]);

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
            {totalOrgLevelsCount ?? 0}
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
          <Typography as="p" variant="stat" tabular data-testid="job-groups-count">
            0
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
          <Typography as="p" variant="stat" tabular data-testid="locations-count">
            0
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
              orgLevels={orgLevels}
              loading={loading}
              error={error}
              searchValue={searchInput}
              onSearchChange={handleSearchChange}
              onRefresh={() => loadOrgLevels(urlSearch)}
            />
          </div>
        )}

        {activeTab === "job-groups" && (
          <div
            role="tabpanel"
            id="panel-job-groups"
            aria-labelledby="tab-job-groups"
          >
            <BentoCard
              title="Job groups"
              description="Compensation job families and descriptions."
            >
              <InnerPanel className="text-sm text-text-2">
                Job Groups management will be enabled here in the next step.
              </InnerPanel>
            </BentoCard>
          </div>
        )}

        {activeTab === "locations" && (
          <div
            role="tabpanel"
            id="panel-locations"
            aria-labelledby="tab-locations"
          >
            <BentoCard
              title="Locations"
              description="Country pay multipliers and local currency links."
            >
              <InnerPanel className="text-sm text-text-2">
                Locations management will be enabled here in the next step.
              </InnerPanel>
            </BentoCard>
          </div>
        )}
      </div>
    </div>
  );
}
