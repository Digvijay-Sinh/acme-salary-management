import { Suspense } from "react";
import type { Metadata } from "next";
import { AuditTrailWorkspace } from "@/components/audit-trail/audit-trail-workspace";
import { parseAuditTrailQueryFromSearchParams } from "@/services/audit-trail.service";

export const metadata: Metadata = {
  title: "Audit trail — ACME Pay",
  description: "Compensation change history and HR audit log.",
};

interface AuditTrailPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function toUrlSearchParams(
  raw: Record<string, string | string[] | undefined>
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") {
      params.set(key, value);
    } else if (Array.isArray(value) && value[0]) {
      params.set(key, value[0]);
    }
  }
  return params;
}

export default async function AuditTrailPage({
  searchParams,
}: AuditTrailPageProps) {
  const resolvedParams = await searchParams;
  const initialQuery = parseAuditTrailQueryFromSearchParams(
    toUrlSearchParams(resolvedParams)
  );

  return (
    <Suspense
      fallback={
        <div className="text-xs text-text-2 p-unit-4">Loading audit trail…</div>
      }
    >
      <AuditTrailWorkspace initialQuery={initialQuery} />
    </Suspense>
  );
}
