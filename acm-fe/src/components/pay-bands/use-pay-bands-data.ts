"use client";

import * as React from "react";
import { getApiErrorMessage } from "@/lib/api-client";
import { currenciesService, type Currency } from "@/services/currencies.service";
import { jobGroupsService, type JobGroup } from "@/services/job-groups.service";
import { locationsService, type Location } from "@/services/locations.service";
import { orgLevelsService, type OrgLevel } from "@/services/org-levels.service";

export type PayBandsTab = "org-levels" | "job-groups" | "locations";

interface TabState<T> {
  items: T[];
  totalCount: number | null;
  loading: boolean;
  error: string | null;
}

function createInitialState<T>(loading = false): TabState<T> {
  return { items: [], totalCount: null, loading, error: null };
}

async function fetchMasterList<T>(
  listFn: (search?: string) => Promise<T[]>,
  searchQuery: string,
  setState: React.Dispatch<React.SetStateAction<TabState<T>>>,
  fallbackError: string
): Promise<void> {
  setState((prev) => ({ ...prev, loading: true, error: null }));
  try {
    const trimmed = searchQuery.trim();
    const [filtered, all] = await Promise.all([
      listFn(trimmed),
      trimmed ? listFn() : Promise.resolve(null),
    ]);
    setState({
      items: filtered,
      totalCount: all ? all.length : filtered.length,
      loading: false,
      error: null,
    });
  } catch (err) {
    setState((prev) => ({
      ...prev,
      loading: false,
      error: getApiErrorMessage(err, fallbackError),
    }));
  }
}

export function usePayBandsData(activeTab: PayBandsTab, urlSearch: string) {
  const [orgLevelsState, setOrgLevelsState] = React.useState<TabState<OrgLevel>>(
    () => createInitialState<OrgLevel>(true)
  );
  const [jobGroupsState, setJobGroupsState] = React.useState<TabState<JobGroup>>(
    () => createInitialState<JobGroup>()
  );
  const [locationsState, setLocationsState] = React.useState<TabState<Location>>(
    () => createInitialState<Location>()
  );
  const [currencies, setCurrencies] = React.useState<Currency[]>([]);

  const loadOrgLevels = React.useCallback(
    (searchQuery: string) =>
      fetchMasterList(
        orgLevelsService.list,
        searchQuery,
        setOrgLevelsState,
        "Unable to load org levels right now."
      ),
    []
  );

  const loadJobGroups = React.useCallback(
    (searchQuery: string) =>
      fetchMasterList(
        jobGroupsService.list,
        searchQuery,
        setJobGroupsState,
        "Unable to load job groups right now."
      ),
    []
  );

  const loadLocations = React.useCallback(async (searchQuery: string) => {
    setLocationsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const trimmed = searchQuery.trim();
      const [filtered, all, currencyList] = await Promise.all([
        locationsService.list(trimmed),
        trimmed ? locationsService.list() : Promise.resolve(null),
        currenciesService.list(),
      ]);
      setCurrencies(currencyList);
      setLocationsState({
        items: filtered,
        totalCount: all ? all.length : filtered.length,
        loading: false,
        error: null,
      });
    } catch (err) {
      setLocationsState((prev) => ({
        ...prev,
        loading: false,
        error: getApiErrorMessage(err, "Unable to load locations right now."),
      }));
    }
  }, []);

  React.useEffect(() => {
    const loaders: Array<{
      tab: PayBandsTab;
      totalCount: number | null;
      loadActive: () => Promise<void>;
      loadCount: () => Promise<unknown[]>;
      setState: React.Dispatch<React.SetStateAction<TabState<never>>>;
    }> = [
      {
        tab: "org-levels",
        totalCount: orgLevelsState.totalCount,
        loadActive: () => loadOrgLevels(urlSearch),
        loadCount: () => orgLevelsService.list(),
        setState: setOrgLevelsState as React.Dispatch<React.SetStateAction<TabState<never>>>,
      },
      {
        tab: "job-groups",
        totalCount: jobGroupsState.totalCount,
        loadActive: () => loadJobGroups(urlSearch),
        loadCount: () => jobGroupsService.list(),
        setState: setJobGroupsState as React.Dispatch<React.SetStateAction<TabState<never>>>,
      },
      {
        tab: "locations",
        totalCount: locationsState.totalCount,
        loadActive: () => loadLocations(urlSearch),
        loadCount: () => locationsService.list(),
        setState: setLocationsState as React.Dispatch<React.SetStateAction<TabState<never>>>,
      },
    ];

    for (const entry of loaders) {
      if (activeTab === entry.tab) {
        void entry.loadActive();
      } else if (entry.totalCount === null) {
        entry
          .loadCount()
          .then((all) =>
            entry.setState((prev) => ({ ...prev, totalCount: all.length }))
          )
          .catch((err) =>
            entry.setState((prev) => ({
              ...prev,
              error: getApiErrorMessage(err, "Unable to load summary count."),
            }))
          );
      }
    }
  }, [
    activeTab,
    jobGroupsState.totalCount,
    loadJobGroups,
    loadLocations,
    loadOrgLevels,
    locationsState.totalCount,
    orgLevelsState.totalCount,
    urlSearch,
  ]);

  return {
    orgLevelsState,
    jobGroupsState,
    locationsState,
    currencies,
    refreshOrgLevels: () => loadOrgLevels(urlSearch),
    refreshJobGroups: () => loadJobGroups(urlSearch),
    refreshLocations: () => loadLocations(urlSearch),
  };
}
