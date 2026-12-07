"use client";

import * as React from "react";
import { getApiErrorMessage } from "@/lib/api-client";
import { currenciesService, type Currency } from "@/services/currencies.service";
import { jobGroupsService, type JobGroup } from "@/services/job-groups.service";
import { locationsService, type Location } from "@/services/locations.service";
import { orgLevelsService, type OrgLevel } from "@/services/org-levels.service";
import { payBandsService, type PayBand } from "@/services/pay-bands.service";

export type PayBandsTab = "pay-bands" | "org-levels" | "job-groups" | "locations";

export interface PayBandsInitialData {
  payBands: PayBand[];
  orgLevels: OrgLevel[];
  jobGroups: JobGroup[];
  locations: Location[];
  currencies: Currency[];
}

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

export function usePayBandsData(
  activeTab: PayBandsTab,
  urlSearch: string,
  orgLevelFilter = "",
  jobGroupFilter = "",
  initialData?: PayBandsInitialData
) {
  const [payBandsState, setPayBandsState] = React.useState<TabState<PayBand>>(
    () =>
      initialData
        ? {
            items: initialData.payBands,
            totalCount: initialData.payBands.length,
            loading: false,
            error: null,
          }
        : createInitialState<PayBand>()
  );
  const [orgLevelsState, setOrgLevelsState] = React.useState<TabState<OrgLevel>>(
    () =>
      initialData
        ? {
            items: initialData.orgLevels,
            totalCount: initialData.orgLevels.length,
            loading: false,
            error: null,
          }
        : createInitialState<OrgLevel>(true)
  );
  const [jobGroupsState, setJobGroupsState] = React.useState<TabState<JobGroup>>(
    () =>
      initialData
        ? {
            items: initialData.jobGroups,
            totalCount: initialData.jobGroups.length,
            loading: false,
            error: null,
          }
        : createInitialState<JobGroup>()
  );
  const [locationsState, setLocationsState] = React.useState<TabState<Location>>(
    () =>
      initialData
        ? {
            items: initialData.locations,
            totalCount: initialData.locations.length,
            loading: false,
            error: null,
          }
        : createInitialState<Location>()
  );
  const [currencies, setCurrencies] = React.useState<Currency[]>(
    () => initialData?.currencies ?? []
  );

  const skipInitialFetchRef = React.useRef(
    Boolean(initialData && !urlSearch.trim() && !orgLevelFilter && !jobGroupFilter)
  );

  const loadPayBands = React.useCallback(
    async (searchQuery: string, orgLevelId: string, jobGroupId: string) => {
      setPayBandsState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const trimmed = searchQuery.trim();
        const hasFilters = Boolean(trimmed || orgLevelId || jobGroupId);
        const [filtered, all] = await Promise.all([
          payBandsService.list({
            search: trimmed || undefined,
            orgLevelId: orgLevelId || undefined,
            jobGroupId: jobGroupId || undefined,
          }),
          hasFilters ? payBandsService.list() : Promise.resolve(null),
        ]);
        setPayBandsState({
          items: filtered,
          totalCount: all ? all.length : filtered.length,
          loading: false,
          error: null,
        });
      } catch (err) {
        setPayBandsState((prev) => ({
          ...prev,
          loading: false,
          error: getApiErrorMessage(err, "Unable to load pay scales right now."),
        }));
      }
    },
    []
  );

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
    if (skipInitialFetchRef.current) {
      skipInitialFetchRef.current = false;
      return;
    }

    if (activeTab === "pay-bands") {
      void loadPayBands(urlSearch, orgLevelFilter, jobGroupFilter);
    } else if (payBandsState.totalCount === null) {
      payBandsService
        .list()
        .then((all) =>
          setPayBandsState((prev) => ({ ...prev, totalCount: all.length }))
        )
        .catch((err) =>
          setPayBandsState((prev) => ({
            ...prev,
            error: getApiErrorMessage(err, "Unable to load summary count."),
          }))
        );
    }

    const masterLoaders: Array<{
      tab: PayBandsTab;
      totalCount: number | null;
      loadActive: () => Promise<void>;
      loadAll: () => Promise<unknown[]>;
      setState: React.Dispatch<React.SetStateAction<TabState<never>>>;
    }> = [
      {
        tab: "org-levels",
        totalCount: orgLevelsState.totalCount,
        loadActive: () => loadOrgLevels(urlSearch),
        loadAll: () => orgLevelsService.list(),
        setState: setOrgLevelsState as React.Dispatch<React.SetStateAction<TabState<never>>>,
      },
      {
        tab: "job-groups",
        totalCount: jobGroupsState.totalCount,
        loadActive: () => loadJobGroups(urlSearch),
        loadAll: () => jobGroupsService.list(),
        setState: setJobGroupsState as React.Dispatch<React.SetStateAction<TabState<never>>>,
      },
      {
        tab: "locations",
        totalCount: locationsState.totalCount,
        loadActive: () => loadLocations(urlSearch),
        loadAll: () => locationsService.list(),
        setState: setLocationsState as React.Dispatch<React.SetStateAction<TabState<never>>>,
      },
    ];

    for (const entry of masterLoaders) {
      if (activeTab === entry.tab) {
        void entry.loadActive();
      } else if (entry.totalCount === null) {
        entry
          .loadAll()
          .then((all) =>
            entry.setState((prev) => ({
              ...prev,
              items: all as never[],
              totalCount: all.length,
            }))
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
    jobGroupFilter,
    jobGroupsState.totalCount,
    loadJobGroups,
    loadLocations,
    loadOrgLevels,
    loadPayBands,
    locationsState.totalCount,
    orgLevelFilter,
    orgLevelsState.totalCount,
    payBandsState.totalCount,
    urlSearch,
  ]);

  return {
    payBandsState,
    orgLevelsState,
    jobGroupsState,
    locationsState,
    currencies,
    refreshPayBands: () => loadPayBands(urlSearch, orgLevelFilter, jobGroupFilter),
    refreshOrgLevels: () => loadOrgLevels(urlSearch),
    refreshJobGroups: () => loadJobGroups(urlSearch),
    refreshLocations: () => loadLocations(urlSearch),
  };
}
