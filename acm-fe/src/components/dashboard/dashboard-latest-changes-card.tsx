import Link from "next/link";
import { History } from "lucide-react";
import { BentoCard, InnerPanel } from "@/components/shared/bento-card";
import {
  formatDashboardChangeTimestamp,
  type DashboardLatestChangeItem,
} from "@/services/dashboard.service";

export interface DashboardLatestChangesCardProps {
  changes: DashboardLatestChangeItem[];
  isLoading?: boolean;
}

export function DashboardLatestChangesCard({
  changes,
  isLoading = false,
}: DashboardLatestChangesCardProps) {
  return (
    <BentoCard
      title={<h2>Latest changes</h2>}
      description="Recent compensation updates"
      action={
        <Link
          href="/audit-trail"
          className="text-xs text-purple-ink hover:underline focus-visible:outline-2 focus-visible:outline-purple focus-visible:outline-offset-2 rounded-control dark:text-purple-soft"
        >
          View all
        </Link>
      }
      className="h-full lg:col-span-7"
      contentClassName="flex flex-1 flex-col"
      aria-busy={isLoading}
    >
      {changes.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left border-collapse">
            <thead>
              <tr className="border-b border-border">
                <th
                  scope="col"
                  className="py-unit-2 pr-unit-4 text-xs text-text-2 font-normal"
                >
                  Who
                </th>
                <th
                  scope="col"
                  className="py-unit-2 px-unit-4 text-xs text-text-2 font-normal"
                >
                  What changed
                </th>
                <th
                  scope="col"
                  className="py-unit-2 pl-unit-4 text-right text-xs text-text-2 font-normal"
                >
                  When
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular-nums">
              {changes.map((change) => (
                <tr
                  key={change.auditId}
                  className="hover:bg-surface-2 bento-transition"
                >
                  <td className="py-unit-2 pr-unit-4 text-xs text-text">
                    {change.entityName}
                  </td>
                  <td className="py-unit-2 px-unit-4 text-xs text-text-2">
                    {change.summary}
                  </td>
                  <td className="py-unit-2 pl-unit-4 text-right fs-2xs text-text-2 whitespace-nowrap">
                    {formatDashboardChangeTimestamp(change.changedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <InnerPanel className="flex flex-1 flex-col items-center justify-center gap-unit-2 py-unit-8 text-center">
          <History aria-hidden="true" className="size-5 text-text-3" />
          <p className="text-sm font-medium text-text">No recent changes</p>
          <p className="text-xs text-text-2">
            No employee or salary updates match the active filters.
          </p>
        </InnerPanel>
      )}
    </BentoCard>
  );
}
