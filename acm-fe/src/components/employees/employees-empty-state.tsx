"use client";

import Link from "next/link";
import { UserPlus, Users } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

export interface EmployeesEmptyStateProps {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export function EmployeesEmptyState({
  hasActiveFilters,
  onClearFilters,
}: EmployeesEmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-unit-2 py-unit-8 text-center">
      <Users className="size-6 text-text-3" aria-hidden="true" />
      <p className="text-sm font-medium text-text">No employees found</p>
      <p className="text-xs text-text-2">
        {hasActiveFilters
          ? "Try adjusting your search or filter criteria."
          : "Add your first employee to check pay bands and track salary history."}
      </p>
      {hasActiveFilters ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClearFilters}
        >
          Clear filters
        </Button>
      ) : (
        <Link
          href="/employees/new"
          className={buttonVariants({ variant: "default", size: "sm" })}
        >
          <UserPlus aria-hidden="true" />
          <span>Add employee</span>
        </Link>
      )}
    </div>
  );
}
