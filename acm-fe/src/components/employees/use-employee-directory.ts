"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  buildDirectorySearchParams,
  employeesService,
  type Employee,
  type EmployeeDirectoryQuery,
  type EmployeeDirectoryResponse,
} from "@/services/employees.service";

export function buildFallbackDirectoryData(
  initialEmployees: Employee[]
): EmployeeDirectoryResponse {
  const activeCount = initialEmployees.filter(
    (e) => e.status === "ACTIVE"
  ).length;
  return {
    employees: initialEmployees,
    pagination: {
      page: 1,
      pageSize: 25,
      totalCount: initialEmployees.length,
      totalPages: initialEmployees.length === 0 ? 0 : 1,
    },
    summary: {
      activeCount,
      leftCount: initialEmployees.length - activeCount,
      bandCounts: {
        all: initialEmployees.length,
        within: initialEmployees.filter((e) => e.bandStatus === "WITHIN").length,
        below: initialEmployees.filter((e) => e.bandStatus === "BELOW").length,
        above: initialEmployees.filter((e) => e.bandStatus === "ABOVE").length,
      },
    },
  };
}

export function useEmployeeDirectory(
  initialData: EmployeeDirectoryResponse,
  initialQuery: EmployeeDirectoryQuery
) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = React.useState<EmployeeDirectoryQuery>(initialQuery);
  const [directory, setDirectory] =
    React.useState<EmployeeDirectoryResponse>(initialData);
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const runQuery = React.useCallback(
    async (nextQuery: EmployeeDirectoryQuery, syncUrl = true) => {
      setQuery(nextQuery);
      setErrorMessage(null);

      if (syncUrl) {
        const params = buildDirectorySearchParams(nextQuery);
        const qs = params.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsLoading(true);

      try {
        const result = await employeesService.listDirectory(
          nextQuery,
          controller.signal
        );
        if (!controller.signal.aborted) {
          setDirectory(result);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setErrorMessage("Unable to load employees. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [pathname, router]
  );

  return { query, directory, setDirectory, isLoading, errorMessage, runQuery };
}
