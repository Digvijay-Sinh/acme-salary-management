import * as React from "react";
import type { Metadata } from "next";
import { EmployeesPlaceholder } from "@/components/employees/employees-placeholder";

export const metadata: Metadata = {
  title: "Employees — ACME Pay",
  description: "Employee directory and compensation records.",
};

type SearchParamValue = string | string[] | undefined;

interface EmployeesPageProps {
  searchParams: Promise<{
    search?: SearchParamValue;
    action?: SearchParamValue;
  }>;
}

function firstParam(value: SearchParamValue): string | undefined {
  return typeof value === "string" ? value : value?.[0];
}

async function EmployeesSection({ searchParams }: EmployeesPageProps) {
  const params = await searchParams;
  return (
    <EmployeesPlaceholder
      search={firstParam(params.search)}
      action={firstParam(params.action)}
    />
  );
}

export default function EmployeesPage({ searchParams }: EmployeesPageProps) {
  return (
    <React.Suspense
      fallback={
        <div className="text-sm text-text-2">Loading employees...</div>
      }
    >
      <EmployeesSection searchParams={searchParams} />
    </React.Suspense>
  );
}
