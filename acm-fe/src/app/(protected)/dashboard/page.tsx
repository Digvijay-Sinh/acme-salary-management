import * as React from "react";
import type { Metadata } from "next";
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import { serverApiGet } from "@/lib/server-api-client";
import {
  EMPTY_DASHBOARD_DATA,
  type DashboardData,
} from "@/services/dashboard.service";
import type { Department } from "@/services/departments.service";
import type { Location } from "@/services/locations.service";
import type { OrgLevel } from "@/services/org-levels.service";

export const metadata: Metadata = {
  title: "Compensation Dashboard — ACME Pay",
  description: "HR compensation management workspace.",
};

async function DashboardSection() {
  const [dashboardRes, locationsRes, departmentsRes, orgLevelsRes] =
    await Promise.all([
      serverApiGet<DashboardData>("/dashboard"),
      serverApiGet<{ locations: Location[] }>("/locations"),
      serverApiGet<{ departments: Department[] }>("/departments"),
      serverApiGet<{ orgLevels: OrgLevel[] }>("/org-levels"),
    ]);

  return (
    <DashboardContent
      initialData={dashboardRes ?? EMPTY_DASHBOARD_DATA}
      countries={locationsRes?.locations ?? []}
      departments={departmentsRes?.departments ?? []}
      orgLevels={orgLevelsRes?.orgLevels ?? []}
    />
  );
}

export default function DashboardPage() {
  return (
    <React.Suspense
      fallback={
        <div className="py-unit-8 text-center text-xs text-text-2">
          Loading dashboard...
        </div>
      }
    >
      <DashboardSection />
    </React.Suspense>
  );
}
