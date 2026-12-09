import { apiFetch } from "@/lib/api-client";
import {
  DEFAULT_AUDIT_TRAIL_QUERY,
  type AuditDaysFilter,
  type AuditFilterAction,
  type AuditRecordType,
  type AuditSortBy,
  type AuditSortOrder,
  type AuditTimelineResponse,
  type AuditTrailFiltersResponse,
  type AuditTrailItem,
  type AuditTrailListResponse,
  type AuditTrailQuery,
} from "./audit-trail.types";

export * from "./audit-trail.types";

const VALID_RECORD_TYPES = new Set<AuditRecordType>([
  "Employee",
  "OrgLevelPayBand",
  "JobGroup",
  "OrgLevel",
  "Location",
  "Department",
  "Currency",
]);

const VALID_ACTIONS = new Set<AuditFilterAction>([
  "CREATE",
  "UPDATE",
  "DELETE",
  "IMPORT",
  "SALARY_CHANGE",
]);

const VALID_DAYS = new Set<AuditDaysFilter>(["all", "7", "30", "90", "custom"]);
const VALID_SORT_BY = new Set<AuditSortBy>(["changedAt", "entity", "action"]);

interface SearchParamsLike {
  get(name: string): string | null;
}

export function parseAuditTrailQueryFromSearchParams(
  searchParams: SearchParamsLike
): AuditTrailQuery {
  const search = searchParams.get("search")?.trim() ?? "";
  const rawRecordType = searchParams.get("recordType");
  const recordType =
    rawRecordType && VALID_RECORD_TYPES.has(rawRecordType as AuditRecordType)
      ? (rawRecordType as AuditRecordType)
      : "all";

  const rawAction = searchParams.get("action");
  const action =
    rawAction && VALID_ACTIONS.has(rawAction as AuditFilterAction)
      ? (rawAction as AuditFilterAction)
      : "all";

  const changedBy = searchParams.get("changedBy")?.trim() || "all";
  const entityId = searchParams.get("entityId")?.trim() || null;

  const from = searchParams.get("from")?.trim() ?? "";
  const to = searchParams.get("to")?.trim() ?? "";
  const rawDays = searchParams.get("days");
  let days: AuditDaysFilter =
    rawDays && VALID_DAYS.has(rawDays as AuditDaysFilter)
      ? (rawDays as AuditDaysFilter)
      : "all";
  if (days === "all" && (from || to)) {
    days = "custom";
  }

  const rawSortBy = searchParams.get("sortBy");
  const sortBy =
    rawSortBy && VALID_SORT_BY.has(rawSortBy as AuditSortBy)
      ? (rawSortBy as AuditSortBy)
      : "changedAt";

  const rawSortOrder = searchParams.get("sortOrder");
  const sortOrder: AuditSortOrder = rawSortOrder === "asc" ? "asc" : "desc";

  const rawPage = Number(searchParams.get("page"));
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  return {
    search,
    recordType,
    action,
    changedBy,
    entityId,
    days,
    from,
    to,
    sortBy,
    sortOrder,
    page,
    pageSize: DEFAULT_AUDIT_TRAIL_QUERY.pageSize,
  };
}

function appendFilterParams(params: URLSearchParams, query: AuditTrailQuery): void {
  if (query.search.trim()) params.set("search", query.search.trim());
  if (query.recordType !== "all") params.set("recordType", query.recordType);
  if (query.action !== "all") params.set("action", query.action);
  if (query.changedBy !== "all") params.set("changedBy", query.changedBy);
  if (query.entityId) params.set("entityId", query.entityId);
  if (query.days === "custom") {
    if (query.from) params.set("from", query.from);
    if (query.to) params.set("to", query.to);
  } else if (query.days !== "all") {
    params.set("days", query.days);
  }
}

export function serializeAuditTrailQueryToSearchParams(
  query: AuditTrailQuery
): URLSearchParams {
  const params = new URLSearchParams();
  appendFilterParams(params, query);
  if (query.days === "custom") params.set("days", "custom");
  if (query.sortBy !== "changedAt") params.set("sortBy", query.sortBy);
  if (query.sortOrder !== "desc") params.set("sortOrder", query.sortOrder);
  if (query.page > 1) params.set("page", String(query.page));
  return params;
}

export function buildAuditTrailApiQueryString(query: AuditTrailQuery): string {
  const params = new URLSearchParams();
  appendFilterParams(params, query);
  params.set("sortBy", query.sortBy);
  params.set("sortOrder", query.sortOrder);
  params.set("page", String(query.page));
  params.set("pageSize", String(query.pageSize));
  return params.toString();
}

export function formatAuditRecordTypeLabel(recordType: AuditRecordType): string {
  switch (recordType) {
    case "Employee":
      return "Employee";
    case "OrgLevelPayBand":
      return "Pay scale";
    case "JobGroup":
      return "Job group";
    case "OrgLevel":
      return "Org level";
    case "Location":
      return "Location";
    case "Department":
      return "Department";
    case "Currency":
      return "Currency";
  }
}

export function formatAuditChangeValue(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  if (typeof value === "object") {
    if (Array.isArray(value)) {
      const records = value.filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === "object"
      );
      const current =
        records.find((item) => item.isCurrent === true) ?? records[0];
      return current ? formatAuditChangeValue(current) : "—";
    }
    const record = value as Record<string, unknown>;
    if (typeof record.basePay === "string" || typeof record.basePay === "number") {
      const amount = record.totalPay ?? record.basePay;
      const currency =
        typeof record.currencyCode === "string" ? record.currencyCode : "";
      return currency ? `${amount} ${currency}` : String(amount);
    }
    if (typeof record.fullName === "string" && record.fullName) {
      return record.fullName;
    }
    if (typeof record.code === "string" && typeof record.name === "string") {
      return `${record.code} · ${record.name}`;
    }
    if (typeof record.name === "string" && record.name) {
      return record.name;
    }
    if (typeof record.country === "string" && record.country) {
      return record.country;
    }
    if (typeof record.code === "string" && record.code) {
      return record.code;
    }
    return JSON.stringify(value);
  }
  return String(value);
}

export function formatAuditTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildAuditCsv(items: AuditTrailItem[]): string {
  const header = [
    "Timestamp",
    "Entity",
    "Entity Type",
    "Entity ID",
    "Action",
    "Changes",
    "Changed By",
  ];

  const rows = items.map((item) => {
    const changesSummary = item.changes
      .map(
        (c) =>
          `${c.label}: ${formatAuditChangeValue(c.oldValue)} -> ${formatAuditChangeValue(c.newValue)}`
      )
      .join("; ");

    return [
      item.changedAt,
      item.entityName,
      formatAuditRecordTypeLabel(item.recordType),
      item.entityId,
      item.actionLabel,
      changesSummary || "—",
      item.actorName,
    ]
      .map(escapeCsvField)
      .join(",");
  });

  return [header.join(","), ...rows].join("\n");
}

export const auditTrailService = {
  list(
    query: AuditTrailQuery,
    options: RequestInit = {}
  ): Promise<AuditTrailListResponse> {
    const qs = buildAuditTrailApiQueryString(query);
    return apiFetch<AuditTrailListResponse>(`/audit-trail?${qs}`, options);
  },

  getFilters(options: RequestInit = {}): Promise<AuditTrailFiltersResponse> {
    return apiFetch<AuditTrailFiltersResponse>("/audit-trail/filters", options);
  },

  getTimeline(
    recordType: AuditRecordType,
    entityId: string,
    sortOrder: AuditSortOrder = "desc",
    options: RequestInit = {}
  ): Promise<AuditTimelineResponse> {
    return apiFetch<AuditTimelineResponse>(
      `/audit-trail/timeline/${encodeURIComponent(recordType)}/${encodeURIComponent(entityId)}?sortOrder=${sortOrder}`,
      options
    );
  },
};
