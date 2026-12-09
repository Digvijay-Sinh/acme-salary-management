import * as React from "react";
import { Badge } from "@/components/ui/badge";
import {
  formatAuditRecordTypeLabel,
  type AuditFilterAction,
  type AuditRecordType,
} from "@/services/audit-trail.service";

export function getEntityBadgeVariant(
  recordType: AuditRecordType
): React.ComponentProps<typeof Badge>["variant"] {
  if (recordType === "Employee") return "default";
  if (recordType === "OrgLevelPayBand") return "success";
  if (recordType === "Location") return "warning";
  return "neutral";
}

export function getActionBadgeVariant(
  action: AuditFilterAction
): React.ComponentProps<typeof Badge>["variant"] {
  if (action === "SALARY_CHANGE") return "success";
  if (action === "DELETE") return "warning";
  if (action === "CREATE" || action === "IMPORT") return "default";
  return "neutral";
}

export function EntityTypeBadge({ recordType }: { recordType: AuditRecordType }) {
  return (
    <Badge variant={getEntityBadgeVariant(recordType)}>
      {formatAuditRecordTypeLabel(recordType)}
    </Badge>
  );
}

export function AuditActionBadge({
  action,
  label,
}: {
  action: AuditFilterAction;
  label: string;
}) {
  return <Badge variant={getActionBadgeVariant(action)}>{label}</Badge>;
}
