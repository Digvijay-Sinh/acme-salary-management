import { Card } from "@/components/ui/card";
import type { AuditTrailSummary } from "@/services/audit-trail.service";

export interface AuditSummaryStripProps {
  summary: AuditTrailSummary;
}

export function AuditSummaryStrip({ summary }: AuditSummaryStripProps) {
  return (
    <section
      aria-label="Audit summary metrics"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-unit-4 items-stretch"
    >
      <Card className="p-unit-5 justify-between gap-unit-2 h-full">
        <div
          data-testid="kpi-total-events"
          className="text-2xl md:text-3xl font-medium text-text tabular-nums"
        >
          {summary.totalEvents.toLocaleString()}
        </div>
        <div className="flex items-center justify-between gap-unit-2">
          <span className="text-xs text-text-2">Matching audit events</span>
          <span className="fs-2xs text-text-3 tabular-nums">100% logged</span>
        </div>
      </Card>

      <Card className="p-unit-5 justify-between gap-unit-2 h-full">
        <div
          data-testid="kpi-employee-events"
          className="text-2xl md:text-3xl font-medium text-purple-ink dark:text-purple-soft tabular-nums"
        >
          {summary.employeeEvents.toLocaleString()}
        </div>
        <div className="flex items-center justify-between gap-unit-2">
          <span className="text-xs text-text-2">Employee &amp; pay changes</span>
          <span className="fs-2xs text-text-3">Profile &amp; salary</span>
        </div>
      </Card>

      <Card className="p-unit-5 justify-between gap-unit-2 h-full">
        <div
          data-testid="kpi-framework-events"
          className="text-2xl md:text-3xl font-medium text-green-ink dark:text-green tabular-nums"
        >
          {summary.frameworkEvents.toLocaleString()}
        </div>
        <div className="flex items-center justify-between gap-unit-2">
          <span className="text-xs text-text-2">Framework &amp; band edits</span>
          <span className="fs-2xs text-text-3">Pay scales &amp; masters</span>
        </div>
      </Card>

      <Card className="p-unit-5 justify-between gap-unit-2 h-full">
        <div
          data-testid="kpi-soft-deletes"
          className="text-2xl md:text-3xl font-medium text-orange-ink dark:text-orange tabular-nums"
        >
          {summary.softDeletes.toLocaleString()}
        </div>
        <div className="flex items-center justify-between gap-unit-2">
          <span className="text-xs text-text-2">Marked as left / archived</span>
          <span className="fs-2xs text-text-3">History preserved</span>
        </div>
      </Card>
    </section>
  );
}
