"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { useAuth } from "@/components/providers/auth-provider";
import { BentoCard } from "@/components/shared/bento-card";
import { InlineAlert } from "@/components/shared/inline-alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { getApiErrorMessage } from "@/lib/api-client";
import type { EmployeeMastersData } from "@/services/employee.types";
import {
  computeTotalPayAndMix,
  employeeFormSchema,
  employeesService,
  type Employee,
  type EmployeeFormValues,
} from "@/services/employees.service";
import { EmployeeIdentityMastersSection } from "./employee-identity-masters-section";
import { EmployeeLifecycleHeader } from "./employee-lifecycle-header";
import { EmployeeLifecycleSidebar } from "./employee-lifecycle-sidebar";
import { EmployeeSalarySection } from "./employee-salary-section";
import { MarkLeftDialog } from "./mark-left-dialog";

export type { EmployeeMastersData };

export interface EmployeeLifecycleFormProps {
  employee?: Employee;
  masters: EmployeeMastersData;
}

export function EmployeeLifecycleForm({
  employee,
  masters,
}: EmployeeLifecycleFormProps) {
  const router = useRouter();
  const { user } = useAuth();
  const isEditing = Boolean(employee);
  const [currentEmployee, setCurrentEmployee] = React.useState<
    Employee | undefined
  >(employee);
  const isLeft = currentEmployee?.status === "LEFT";

  const [serverError, setServerError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(
    null
  );
  const [markLeftOpen, setMarkLeftOpen] = React.useState(false);

  const defaultLocation = masters.locations[0];
  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: {
      employeeCode: currentEmployee?.employeeCode ?? "",
      fullName: currentEmployee?.fullName ?? "",
      email: currentEmployee?.email ?? "",
      jobTitle: currentEmployee?.jobTitle ?? "",
      departmentId:
        currentEmployee?.departmentId ?? masters.departments[0]?.id ?? "",
      orgLevelId: currentEmployee?.orgLevelId ?? masters.orgLevels[0]?.id ?? "",
      jobGroupId: currentEmployee?.jobGroupId ?? masters.jobGroups[0]?.id ?? "",
      locationId: currentEmployee?.locationId ?? defaultLocation?.id ?? "",
      joinedAt: currentEmployee?.joinedAt ?? "",
      currencyCode:
        currentEmployee?.currentSalary?.currencyCode ??
        defaultLocation?.currencyCode ??
        masters.currencies[0]?.code ??
        "USD",
      basePay: currentEmployee?.currentSalary?.basePay ?? 0,
      bonus: currentEmployee?.currentSalary?.bonus ?? 0,
      allowances: currentEmployee?.currentSalary?.allowances ?? 0,
    },
  });

  const watched = useWatch({ control: form.control });
  const selectedOrgLevel = masters.orgLevels.find(
    (ol) => ol.id === watched.orgLevelId
  );
  const selectedJobGroup = masters.jobGroups.find(
    (jg) => jg.id === watched.jobGroupId
  );
  const selectedLocation = masters.locations.find(
    (loc) => loc.id === watched.locationId
  );
  const selectedCurrency = masters.currencies.find(
    (cur) => cur.code === watched.currencyCode
  );
  const matchingPayBand = masters.payBands.find(
    (pb) =>
      pb.orgLevelId === watched.orgLevelId &&
      pb.jobGroupId === watched.jobGroupId
  );

  const basePayNum = Number(watched.basePay ?? 0);
  const payMix = computeTotalPayAndMix(
    basePayNum,
    Number(watched.bonus ?? 0),
    Number(watched.allowances ?? 0)
  );

  const currencySymbols = React.useMemo(
    () => new Map(masters.currencies.map((c) => [c.code, c.symbol])),
    [masters.currencies]
  );

  function handleLocationChange(nextLocationId: string) {
    const loc = masters.locations.find((item) => item.id === nextLocationId);
    if (loc) {
      form.setValue("currencyCode", loc.currencyCode, { shouldValidate: true });
    }
  }

  async function onSubmit(values: EmployeeFormValues) {
    if (isLeft) return;
    setServerError(null);
    setSuccessMessage(null);
    try {
      if (isEditing && currentEmployee) {
        const updated = await employeesService.update(
          currentEmployee.id,
          values
        );
        setCurrentEmployee(updated);
        setSuccessMessage("Employee record updated and logged to audit trail.");
        router.refresh();
      } else {
        const created = await employeesService.create(values);
        router.push(`/employees/${created.id}`);
        router.refresh();
      }
    } catch (error) {
      setServerError(
        getApiErrorMessage(error, "Unable to save employee record.")
      );
    }
  }

  return (
    <div className="flex flex-col gap-unit-4">
      <EmployeeLifecycleHeader
        isEditing={isEditing}
        isLeft={isLeft}
        employee={currentEmployee}
        onMarkLeftClick={() => setMarkLeftOpen(true)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-unit-4 items-start">
        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(onSubmit)}
            className="lg:col-span-8"
          >
            <BentoCard contentClassName="flex flex-col gap-unit-6">
              <EmployeeIdentityMastersSection
                control={form.control}
                masters={masters}
                isLeft={isLeft}
                onLocationChange={handleLocationChange}
              />

              <EmployeeSalarySection
                control={form.control}
                currencies={masters.currencies}
                isLeft={isLeft}
                symbol={selectedCurrency?.symbol ?? "$"}
                payMix={payMix}
              />

              {serverError && <InlineAlert message={serverError} />}
              {successMessage && (
                <div
                  role="status"
                  className="flex items-start gap-unit-2 rounded-inner border border-green/30 bg-green/14 px-unit-3 py-unit-2 text-xs text-green-ink dark:text-green"
                >
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{successMessage}</span>
                </div>
              )}

              {!isLeft && (
                <footer className="flex flex-wrap items-center justify-between gap-unit-3 pt-unit-4 border-t border-border-subtle">
                  <span className="text-xs text-text-2">
                    Checks: non-negative salary, valid currency, unique ID
                  </span>
                  <div className="flex items-center gap-unit-2">
                    <Link
                      href="/employees"
                      className={buttonVariants({ variant: "outline" })}
                    >
                      Cancel
                    </Link>
                    <Button
                      type="submit"
                      disabled={form.formState.isSubmitting}
                    >
                      <Check aria-hidden="true" />
                      <span>
                        {form.formState.isSubmitting
                          ? "Saving..."
                          : isEditing
                            ? "Save changes"
                            : "Save employee"}
                      </span>
                    </Button>
                  </div>
                </footer>
              )}
            </BentoCard>
          </form>
        </Form>

        <EmployeeLifecycleSidebar
          orgLevel={selectedOrgLevel}
          jobGroup={selectedJobGroup}
          location={selectedLocation}
          currency={selectedCurrency}
          payBand={matchingPayBand}
          basePay={basePayNum}
          totalPay={payMix.totalPay}
          hrManagerName={user?.fullName}
          isEditing={isEditing}
          employee={currentEmployee}
          currencySymbols={currencySymbols}
        />
      </div>

      {isEditing && currentEmployee && (
        <MarkLeftDialog
          employee={currentEmployee}
          open={markLeftOpen}
          onOpenChange={setMarkLeftOpen}
          onMarkedAsLeft={(updated) => {
            setCurrentEmployee(updated);
            setSuccessMessage("Employee marked as left. History preserved.");
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
