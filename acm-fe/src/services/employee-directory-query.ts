import type {
  EmployeeBandFilter,
  EmployeeDirectoryQuery,
  EmployeeSortBy,
  EmployeeSortOrder,
  EmployeeStatusFilter,
} from "./employee.types";

export const DEFAULT_DIRECTORY_QUERY: EmployeeDirectoryQuery = {
  search: "",
  country: "",
  department: "",
  level: "",
  status: "active",
  band: "",
  sortBy: "createdAt",
  sortOrder: "desc",
  page: 1,
  pageSize: 25,
};

const VALID_SORT_BY = new Set<EmployeeSortBy>([
  "name",
  "employeeCode",
  "salary",
  "level",
  "joinedAt",
  "createdAt",
]);

function readParam(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
  key: string
): string {
  if (input instanceof URLSearchParams) {
    return input.get(key) ?? "";
  }
  const raw = input[key];
  return Array.isArray(raw) ? (raw[0] ?? "") : (raw ?? "");
}

function appendBaseFilterParams(
  params: URLSearchParams,
  query: EmployeeDirectoryQuery
): void {
  if (query.search.trim()) params.set("search", query.search.trim());
  if (query.country) params.set("country", query.country);
  if (query.department) params.set("department", query.department);
  if (query.level) params.set("level", query.level);
}

export function parseDirectoryQueryFromSearchParams(
  input: URLSearchParams | Record<string, string | string[] | undefined>
): EmployeeDirectoryQuery {
  const rawStatus = readParam(input, "status").trim().toLowerCase();
  const status: EmployeeStatusFilter =
    rawStatus === "left" || rawStatus === "all" || rawStatus === "active"
      ? rawStatus
      : "active";

  const rawBand = readParam(input, "band").trim().toLowerCase();
  const band: EmployeeBandFilter | "" =
    rawBand === "below" || rawBand === "within" || rawBand === "above"
      ? rawBand
      : "";

  const rawSortBy = readParam(input, "sortBy").trim() as EmployeeSortBy;
  const sortBy: EmployeeSortBy = VALID_SORT_BY.has(rawSortBy)
    ? rawSortBy
    : "createdAt";

  const rawSortOrder = readParam(input, "sortOrder").trim().toLowerCase();
  const sortOrder: EmployeeSortOrder =
    rawSortOrder === "asc" || rawSortOrder === "desc"
      ? rawSortOrder
      : sortBy === "createdAt"
        ? "desc"
        : "asc";

  const parsedPage = Number.parseInt(readParam(input, "page"), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const parsedPageSize = Number.parseInt(readParam(input, "pageSize"), 10);
  const pageSize: 25 | 50 | 100 =
    parsedPageSize === 50 || parsedPageSize === 100 ? parsedPageSize : 25;

  return {
    search: readParam(input, "search").trim(),
    country: readParam(input, "country").trim(),
    department: readParam(input, "department").trim(),
    level: readParam(input, "level").trim(),
    status,
    band,
    sortBy,
    sortOrder,
    page,
    pageSize,
  };
}

export function buildDirectorySearchParams(
  query: EmployeeDirectoryQuery
): URLSearchParams {
  const params = new URLSearchParams();
  appendBaseFilterParams(params, query);
  if (query.status !== DEFAULT_DIRECTORY_QUERY.status) {
    params.set("status", query.status);
  }
  if (query.band) params.set("band", query.band);
  if (
    query.sortBy !== DEFAULT_DIRECTORY_QUERY.sortBy ||
    query.sortOrder !== DEFAULT_DIRECTORY_QUERY.sortOrder
  ) {
    params.set("sortBy", query.sortBy);
    params.set("sortOrder", query.sortOrder);
  }
  if (query.page > 1) params.set("page", String(query.page));
  if (query.pageSize !== DEFAULT_DIRECTORY_QUERY.pageSize) {
    params.set("pageSize", String(query.pageSize));
  }
  return params;
}

export function buildDirectoryApiQueryString(
  query: EmployeeDirectoryQuery
): string {
  const params = new URLSearchParams();
  appendBaseFilterParams(params, query);
  params.set("status", query.status.toUpperCase());
  if (query.band) params.set("band", query.band.toUpperCase());
  params.set("sortBy", query.sortBy);
  params.set("sortOrder", query.sortOrder);
  params.set("page", String(query.page));
  params.set("pageSize", String(query.pageSize));
  return `?${params.toString()}`;
}
