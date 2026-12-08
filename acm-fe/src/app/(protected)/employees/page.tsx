import * as React from "react";
import type { Metadata } from "next";
import { EmployeesListWorkspace } from "@/components/employees/employees-list-workspace";
import { serverApiGet } from "@/lib/server-api-client";
import type { Employee } from "@/services/employees.service";

export const metadata: Metadata = {
  title: "Employees — ACME Pay",
  description: "Employee directory and compensation records.",
};

async function EmployeesSection() {
  const data = await serverApiGet<{ employees: Employee[] }>("/employees");
  return <EmployeesListWorkspace initialEmployees={data?.employees ?? []} />;
}

export default function EmployeesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="py-unit-8 text-center text-xs text-text-2">
          Loading employees...
        </div>
      }
    >
      <EmployeesSection />
    </React.Suspense>
  );
}
