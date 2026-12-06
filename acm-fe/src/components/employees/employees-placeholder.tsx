import Link from "next/link";
import { BentoCard, InnerPanel } from "@/components/shared/bento-card";
import { buttonVariants } from "@/components/ui/button";

export interface EmployeesPlaceholderProps {
  search?: string;
  action?: string;
}

export function EmployeesPlaceholder({
  search,
  action,
}: EmployeesPlaceholderProps) {
  const trimmedSearch = search?.trim();
  const isAddAction = action === "add";

  return (
    <div className="flex flex-col gap-unit-5">
      <div className="flex flex-col gap-unit-1">
        <h1 className="text-lg font-medium text-text">Employees</h1>
        <p className="text-xs text-text-2">
          Employee directory and compensation records.
        </p>
      </div>

      {isAddAction && (
        <BentoCard
          title="Add employee"
          description="Employee onboarding form will be connected here."
          action={
            <Link
              href="/employees"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Close
            </Link>
          }
        >
          <InnerPanel className="text-sm text-text-2">
            Add employee workflow placeholder — ready for employee onboarding
            form integration.
          </InnerPanel>
        </BentoCard>
      )}

      {trimmedSearch && (
        <BentoCard
          title="Active search"
          action={
            <Link
              href="/employees"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Clear search
            </Link>
          }
        >
          <InnerPanel className="text-sm text-text-2">
            Filtering by{" "}
            <strong className="text-text">{trimmedSearch}</strong>.
          </InnerPanel>
        </BentoCard>
      )}

      <BentoCard
        title="Employee directory"
        description="Searchable roster, pay band alignment, and salary controls will appear here."
      >
        <InnerPanel className="text-sm text-text-2">
          No employees loaded yet. This protected route is active and ready for
          employee management features.
        </InnerPanel>
      </BentoCard>
    </div>
  );
}
