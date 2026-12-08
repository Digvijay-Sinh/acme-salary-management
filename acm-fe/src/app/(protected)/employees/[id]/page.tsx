import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmployeeLifecycleForm } from "@/components/employees/employee-lifecycle-form";
import { serverApiGet } from "@/lib/server-api-client";
import { fetchEmployeeMasters } from "@/services/employee-masters.server";
import type { Employee } from "@/services/employees.service";

export const metadata: Metadata = {
  title: "Employee details — ACME Pay",
  description: "View and update employee profile, compensation, and salary history.",
};

interface EmployeeDetailPageProps {
  params: Promise<{ id: string }>;
}

async function EmployeeDetailSection({ params }: EmployeeDetailPageProps) {
  const { id } = await params;

  const [employeeRes, masters] = await Promise.all([
    serverApiGet<{ employee: Employee }>(`/employees/${id}`),
    fetchEmployeeMasters(),
  ]);

  if (!employeeRes?.employee) {
    notFound();
  }

  return (
    <EmployeeLifecycleForm
      employee={employeeRes.employee}
      masters={masters}
    />
  );
}

export default function EmployeeDetailPage({
  params,
}: EmployeeDetailPageProps) {
  return (
    <React.Suspense
      fallback={
        <div className="py-unit-8 text-center text-xs text-text-2">
          Loading employee details...
        </div>
      }
    >
      <EmployeeDetailSection params={params} />
    </React.Suspense>
  );
}
