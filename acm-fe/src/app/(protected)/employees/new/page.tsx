import * as React from "react";
import type { Metadata } from "next";
import { EmployeeLifecycleForm } from "@/components/employees/employee-lifecycle-form";
import { fetchEmployeeMasters } from "@/services/employee-masters.server";

export const metadata: Metadata = {
  title: "Add employee — ACME Pay",
  description: "Onboard a new employee with live pay band validation.",
};

async function NewEmployeeSection() {
  const masters = await fetchEmployeeMasters();
  return <EmployeeLifecycleForm masters={masters} />;
}

export default function NewEmployeePage() {
  return (
    <React.Suspense
      fallback={
        <div className="py-unit-8 text-center text-xs text-text-2">
          Loading employee form...
        </div>
      }
    >
      <NewEmployeeSection />
    </React.Suspense>
  );
}
