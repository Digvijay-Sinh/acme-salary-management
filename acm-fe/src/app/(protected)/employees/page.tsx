import * as React from "react";
import type { Metadata } from "next";
import { EmployeesListWorkspace } from "@/components/employees/employees-list-workspace";
import { serverApiGet } from "@/lib/server-api-client";
import type { Department } from "@/services/departments.service";
import {
  buildDirectoryApiQueryString,
  parseDirectoryQueryFromSearchParams,
  type EmployeeDirectoryResponse,
} from "@/services/employees.service";
import type { Location } from "@/services/locations.service";
import type { OrgLevel } from "@/services/org-levels.service";

export const metadata: Metadata = {
  title: "Employees — ACME Pay",
  description: "Employee directory and compensation records.",
};

export const instant = false;

interface EmployeesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function EmployeesSection({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedParams = await searchParams;
  const initialQuery = parseDirectoryQueryFromSearchParams(resolvedParams);
  const apiQs = buildDirectoryApiQueryString(initialQuery);

  const [directoryRes, locationsRes, departmentsRes, orgLevelsRes] =
    await Promise.all([
      serverApiGet<EmployeeDirectoryResponse>(`/employees${apiQs}`),
      serverApiGet<{ locations: Location[] }>("/locations"),
      serverApiGet<{ departments: Department[] }>("/departments"),
      serverApiGet<{ orgLevels: OrgLevel[] }>("/org-levels"),
    ]);

  const initialData: EmployeeDirectoryResponse = directoryRes ?? {
    employees: [],
    pagination: {
      page: initialQuery.page,
      pageSize: initialQuery.pageSize,
      totalCount: 0,
      totalPages: 0,
    },
    summary: {
      activeCount: 0,
      leftCount: 0,
      bandCounts: { all: 0, within: 0, below: 0, above: 0 },
    },
  };

  return (
    <EmployeesListWorkspace
      initialData={initialData}
      initialQuery={initialQuery}
      countries={locationsRes?.locations ?? []}
      departments={departmentsRes?.departments ?? []}
      orgLevels={orgLevelsRes?.orgLevels ?? []}
    />
  );
}

export default function EmployeesPage({ searchParams }: EmployeesPageProps) {
  return (
    <React.Suspense
      fallback={
        <div className="py-unit-8 text-center text-xs text-text-2">
          Loading employees...
        </div>
      }
    >
      <EmployeesSection searchParams={searchParams} />
    </React.Suspense>
  );
}
