import { AuditAction } from '../models/auditModelFactory';

export type AuditRecordType =
  | 'Employee'
  | 'OrgLevelPayBand'
  | 'JobGroup'
  | 'OrgLevel'
  | 'Location'
  | 'Department'
  | 'Currency';

export type AuditFilterAction = AuditAction | 'SALARY_CHANGE';

export type AuditSortBy = 'changedAt' | 'entity' | 'action';

export type AuditSortOrder = 'asc' | 'desc';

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

export interface RawAuditRow {
  auditId: string;
  entityId: string;
  recordType: AuditRecordType;
  sourceTable: string;
  rawAction: AuditAction;
  action: AuditFilterAction;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  changedBy: string | null;
  changedAt: Date | string;
  actorName: string | null;
  actorEmail: string | null;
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

export interface AuditTrailQuery {
  search?: string;
  recordType?: AuditRecordType;
  action?: AuditFilterAction;
  changedBy?: string;
  entityId?: string;
  from?: string;
  to?: string;
  days?: 7 | 30 | 90;
  sortBy?: AuditSortBy;
  sortOrder?: AuditSortOrder;
  page?: number;
  pageSize?: number;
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

export interface AuditReferenceLookups {
  employees: Record<string, string>;
  orgLevels: Record<string, string>;
  jobGroups: Record<string, string>;
  departments: Record<string, string>;
  locations: Record<string, string>;
}
