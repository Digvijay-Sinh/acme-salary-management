"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, UserMinus } from "lucide-react";
import { StatusChip } from "@/components/shared/status-chip";
import { Button } from "@/components/ui/button";
import type { Employee } from "@/services/employees.service";

export interface EmployeeLifecycleHeaderProps {
  isEditing: boolean;
  isLeft: boolean;
  employee?: Employee;
  onMarkLeftClick: () => void;
}

export function EmployeeLifecycleHeader({
  isEditing,
  isLeft,
  employee,
  onMarkLeftClick,
}: EmployeeLifecycleHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-unit-3 px-unit-1">
      <div className="flex flex-col gap-unit-1">
        <Link
          href="/employees"
          className="inline-flex items-center gap-unit-1.5 text-xs text-purple hover:underline w-fit rounded-control focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to employees</span>
        </Link>
        <div className="flex flex-wrap items-center gap-unit-3">
          <h1 className="fs-lg text-text">
            {isEditing ? (employee?.fullName ?? "Employee") : "Add employee"}
          </h1>
          {isEditing && employee && (
            <StatusChip
              status={isLeft ? "neutral" : "active"}
              label={
                isLeft
                  ? `Left${employee.leftAt ? ` · ${employee.leftAt}` : ""}`
                  : "Active"
              }
            />
          )}
        </div>
        <p className="text-xs text-text-2">
          {isLeft
            ? "This employee has left. Their profile and salary history are read-only."
            : "Enter employee details and local salary. Changes are checked against pay bands and logged automatically."}
        </p>
      </div>

      {isEditing && !isLeft && employee && (
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={onMarkLeftClick}
        >
          <UserMinus aria-hidden="true" />
          <span>Mark as left</span>
        </Button>
      )}
    </div>
  );
}
