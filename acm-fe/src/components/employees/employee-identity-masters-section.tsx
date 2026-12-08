"use client";

import * as React from "react";
import type { Control } from "react-hook-form";
import { FormInput } from "@/components/shared/form/form-input";
import { FormSelect } from "@/components/shared/form/form-select";
import type { EmployeeMastersData } from "@/services/employee.types";
import type { EmployeeFormValues } from "@/services/employees.service";

export interface EmployeeIdentityMastersSectionProps {
  control: Control<EmployeeFormValues>;
  masters: EmployeeMastersData;
  isLeft: boolean;
  onLocationChange: (nextLocationId: string) => void;
}

export function EmployeeIdentityMastersSection({
  control,
  masters,
  isLeft,
  onLocationChange,
}: EmployeeIdentityMastersSectionProps) {
  return (
    <>
      <section className="flex flex-col gap-unit-4">
        <div>
          <h2 className="fs-md text-text">Identity &amp; role</h2>
          <p className="text-xs text-text-2">
            Unique employee ID is required and cannot duplicate an existing
            record.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-unit-4">
          <FormInput
            control={control}
            name="employeeCode"
            label="Employee ID"
            placeholder="e.g. ACM-8842"
            required
            disabled={isLeft}
            className="tabular-nums"
          />
          <FormInput
            control={control}
            name="fullName"
            label="Full name"
            placeholder="e.g. Clara Lindqvist"
            required
            disabled={isLeft}
          />
          <FormInput
            control={control}
            name="email"
            type="email"
            label="Work email"
            placeholder="name@acme.com"
            disabled={isLeft}
          />
          <FormInput
            control={control}
            name="jobTitle"
            label="Job title"
            placeholder="e.g. Senior Product Designer"
            disabled={isLeft}
          />
        </div>
      </section>

      <section className="flex flex-col gap-unit-4 pt-unit-4 border-t border-border-subtle">
        <div>
          <h2 className="fs-md text-text">
            Compensation masters &amp; start date
          </h2>
          <p className="text-xs text-text-2">
            Pay scale is resolved from Org level × Job group × Location
            multiplier.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-unit-4">
          <FormSelect
            control={control}
            name="departmentId"
            label="Department"
            required
            disabled={isLeft}
            options={masters.departments.map((d) => ({
              value: d.id,
              label: `${d.code} — ${d.name}`,
            }))}
          />
          <FormSelect
            control={control}
            name="orgLevelId"
            label="Org level"
            required
            disabled={isLeft}
            options={masters.orgLevels.map((ol) => ({
              value: ol.id,
              label: `${ol.code} · ${ol.name}`,
            }))}
          />
          <FormSelect
            control={control}
            name="jobGroupId"
            label="Job group"
            required
            disabled={isLeft}
            options={masters.jobGroups.map((jg) => ({
              value: jg.id,
              label: `${jg.code} — ${jg.name}`,
            }))}
          />
          <FormSelect
            control={control}
            name="locationId"
            label="Location"
            required
            disabled={isLeft}
            onValueChange={onLocationChange}
            options={masters.locations.map((loc) => ({
              value: loc.id,
              label: `${loc.country} (${Math.round(loc.payMultiplier * 100)}%)`,
            }))}
          />
          <FormInput
            control={control}
            name="joinedAt"
            type="date"
            label="Start date"
            disabled={isLeft}
            className="tabular-nums"
          />
        </div>
      </section>
    </>
  );
}
