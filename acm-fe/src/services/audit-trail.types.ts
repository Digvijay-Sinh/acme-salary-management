export type AuditRecordType =
  | "Employee"
  | "OrgLevelPayBand"
  | "JobGroup"
  | "OrgLevel"
  | "Location"
  | "Department"
  | "Currency";

export type AuditFilterAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "IMPORT"
  | "SALARY_CHANGE";

export type AuditSortBy = "changedAt" | "entity" | "action";
export type AuditSortOrder = "asc" | "desc";
export type AuditDaysFilter = "all" | "7" | "30" | "90" | "custom";

export interface AuditChangeItem {
  field: string;
  label: string;
  oldValue: unknown;
  newValue: unknown;
}

export interface AuditActor {
  id: string;
  fullName: string;
  email: string;
}

export interface AuditEntitySummary {
  entityId: string;
  recordType: AuditRecordType;
  entityName: string;
}

export interface AuditTrailItem {
  auditId: string;
  entityId: string;
  recordType: AuditRecordType;
  entityName: string;
  action: AuditFilterAction;
  actionLabel: string;
  changes: AuditChangeItem[];
  changedBy: string | null;
  actorName: string;
  actorEmail: string | null;
  changedAt: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
}

export interface AuditTrailSummary {
  totalEvents: number;
  employeeEvents: number;
  frameworkEvents: number;
  softDeletes: number;
}

export interface AuditTrailPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AuditTrailListResponse {
  items: AuditTrailItem[];
  pagination: AuditTrailPagination;
  summary: AuditTrailSummary;
}

export interface AuditTrailFiltersResponse {
  actors: AuditActor[];
  entities: AuditEntitySummary[];
}

export interface AuditTimelineResponse {
  entity: AuditEntitySummary;
  events: AuditTrailItem[];
}

export interface AuditTrailQuery {
  search: string;
  recordType: "all" | AuditRecordType;
  action: "all" | AuditFilterAction;
  changedBy: "all" | string;
  entityId: string | null;
  days: AuditDaysFilter;
  from: string;
  to: string;
  sortBy: AuditSortBy;
  sortOrder: AuditSortOrder;
  page: number;
  pageSize: number;
}

export const DEFAULT_AUDIT_TRAIL_QUERY: AuditTrailQuery = {
  search: "",
  recordType: "all",
  action: "all",
  changedBy: "all",
  entityId: null,
  days: "all",
  from: "",
  to: "",
  sortBy: "changedAt",
  sortOrder: "desc",
  page: 1,
  pageSize: 8,
};
