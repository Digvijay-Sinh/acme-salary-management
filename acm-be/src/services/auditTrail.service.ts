import { auditTrailRepository } from '../repositories/auditTrail.repository';
import {
  AuditChangeItem,
  AuditEntitySummary,
  AuditFilterAction,
  AuditRecordType,
  AuditReferenceLookups,
  AuditSortBy,
  AuditSortOrder,
  AuditTimelineResponse,
  AuditTrailFiltersResponse,
  AuditTrailItem,
  AuditTrailListResponse,
  AuditTrailQuery,
  AuditTrailSummary,
  RawAuditRow,
} from '../types/auditTrail.types';

const IGNORED_AUDIT_KEYS = new Set([
  'createdAt',
  'updatedAt',
  'id',
  'auditId',
  'passwordHash',
  // Eager-loaded Sequelize associations leaked into snapshots; FK columns (*Id / currencyCode) are audited instead.
  'jobGroup',
  'orgLevel',
  'department',
  'location',
  'currency',
]);

const FIELD_LABELS: Record<string, string> = {
  basePay: 'Base salary',
  bonus: 'Annual bonus',
  allowances: 'Allowances',
  totalPay: 'Total pay',
  currencyCode: 'Currency',
  effectiveFrom: 'Effective from',
  effectiveTo: 'Effective to',
  isCurrent: 'Current salary',
  fullName: 'Full name',
  employeeCode: 'Employee ID',
  email: 'Email',
  jobTitle: 'Job title',
  departmentId: 'Department',
  orgLevelId: 'Org level',
  jobGroupId: 'Job group',
  locationId: 'Location',
  status: 'Employment status',
  joinedAt: 'Joined date',
  leftAt: 'Left date',
  deletedAt: 'Archived at',
  minBasePayUsd: 'Band min (USD)',
  midBasePayUsd: 'Band midpoint (USD)',
  maxBasePayUsd: 'Band max (USD)',
  payMultiplier: 'Location multiplier',
  usdExchangeRate: 'Reporting FX rate',
  name: 'Name',
  code: 'Code',
  description: 'Description',
  rankOrder: 'Rank order',
  country: 'Country',
  symbol: 'Symbol',
};

const EMPTY_LOOKUPS: AuditReferenceLookups = {
  employees: {},
  orgLevels: {},
  jobGroups: {},
  departments: {},
  locations: {},
};

export function formatFieldLabel(field: string): string {
  if (FIELD_LABELS[field]) {
    return FIELD_LABELS[field];
  }
  const spaced = field.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function resolveFieldValue(
  field: string,
  value: unknown,
  lookups: AuditReferenceLookups
): unknown {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'string') {
    if (field === 'status') {
      if (value === 'ACTIVE') return 'Active';
      if (value === 'LEFT') return 'Left (Archived)';
    }
    if (field === 'orgLevelId' && lookups.orgLevels[value]) {
      return lookups.orgLevels[value];
    }
    if (field === 'jobGroupId' && lookups.jobGroups[value]) {
      return lookups.jobGroups[value];
    }
    if (field === 'departmentId' && lookups.departments[value]) {
      return lookups.departments[value];
    }
    if (field === 'locationId' && lookups.locations[value]) {
      return lookups.locations[value];
    }
  }
  return value;
}

function areAuditValuesEqual(a: unknown, b: unknown): boolean {
  if (a === b) {
    return true;
  }
  if ((a === null || a === undefined) && (b === null || b === undefined)) {
    return true;
  }
  return JSON.stringify(a) === JSON.stringify(b);
}

export function getActionLabel(
  action: AuditFilterAction,
  recordType: AuditRecordType
): string {
  switch (action) {
    case 'SALARY_CHANGE':
      return 'Salary change';
    case 'CREATE':
      return 'Created';
    case 'UPDATE':
      return 'Updated';
    case 'IMPORT':
      return 'Bulk import';
    case 'DELETE':
      return recordType === 'Employee' ? 'Marked as left' : 'Archived';
  }
}

export function resolveEntityName(
  recordType: AuditRecordType,
  newValues: Record<string, unknown> | null,
  oldValues: Record<string, unknown> | null,
  entityId: string,
  lookups: AuditReferenceLookups = EMPTY_LOOKUPS
): string {
  const snapshot = newValues ?? oldValues ?? {};

  switch (recordType) {
    case 'Employee': {
      const fullName = snapshot.fullName;
      if (typeof fullName === 'string' && fullName.trim()) {
        return fullName.trim();
      }
      const first = typeof snapshot.firstName === 'string' ? snapshot.firstName.trim() : '';
      const last = typeof snapshot.lastName === 'string' ? snapshot.lastName.trim() : '';
      if (first || last) {
        return `${first} ${last}`.trim();
      }
      if (lookups.employees[entityId]) {
        return lookups.employees[entityId];
      }
      const employeeCode = snapshot.employeeCode;
      if (typeof employeeCode === 'string' && employeeCode.trim()) {
        return employeeCode.trim();
      }
      return entityId;
    }
    case 'OrgLevelPayBand': {
      const jobGroupId = typeof snapshot.jobGroupId === 'string' ? snapshot.jobGroupId : '';
      const orgLevelId = typeof snapshot.orgLevelId === 'string' ? snapshot.orgLevelId : '';
      const jobGroupName = lookups.jobGroups[jobGroupId];
      const orgLevelName = lookups.orgLevels[orgLevelId];
      if (jobGroupName && orgLevelName) {
        return `${jobGroupName} · ${orgLevelName}`;
      }
      return `Pay band ${entityId.slice(0, 8)}`;
    }
    case 'JobGroup':
    case 'Department': {
      const name = snapshot.name;
      if (typeof name === 'string' && name.trim()) {
        return name.trim();
      }
      const code = snapshot.code;
      return typeof code === 'string' && code.trim() ? code.trim() : entityId;
    }
    case 'OrgLevel': {
      const code = typeof snapshot.code === 'string' ? snapshot.code.trim() : '';
      const name = typeof snapshot.name === 'string' ? snapshot.name.trim() : '';
      if (code && name) {
        return `${code} · ${name}`;
      }
      return name || code || entityId;
    }
    case 'Location': {
      const country = snapshot.country;
      if (typeof country === 'string' && country.trim()) {
        return country.trim();
      }
      return entityId;
    }
    case 'Currency': {
      const code = typeof snapshot.code === 'string' ? snapshot.code.trim() : entityId;
      const name = typeof snapshot.name === 'string' ? snapshot.name.trim() : '';
      return name ? `${code} · ${name}` : code;
    }
  }
}

export function computeAuditChanges(
  oldValues: Record<string, unknown> | null,
  newValues: Record<string, unknown> | null,
  action: AuditFilterAction,
  recordType: AuditRecordType,
  lookups: AuditReferenceLookups = EMPTY_LOOKUPS,
  sourceTable?: string
): AuditChangeItem[] {
  const isSalaryDetail = sourceTable === 'employeeSalaryDetailsAudit';
  const shouldIgnore = (key: string) =>
    IGNORED_AUDIT_KEYS.has(key) ||
    (isSalaryDetail && key === 'employeeId') ||
    (key === 'salaryDetails' && !(action === 'DELETE' && recordType === 'Employee'));

  if (action === 'DELETE' && !newValues) {
    const changes: AuditChangeItem[] = [
      recordType === 'Employee'
        ? {
            field: 'status',
            label: 'Employment status',
            oldValue: 'Active',
            newValue: 'Left (Archived)',
          }
        : {
            field: 'deletedAt',
            label: 'Record status',
            oldValue: 'Active',
            newValue: 'Archived',
          },
    ];

    if (oldValues) {
      for (const [key, val] of Object.entries(oldValues)) {
        if (shouldIgnore(key) || key === 'status' || key === 'deletedAt') {
          continue;
        }
        if (val !== null && val !== undefined && val !== '') {
          changes.push({
            field: key,
            label: formatFieldLabel(key),
            oldValue: resolveFieldValue(key, val, lookups),
            newValue: null,
          });
        }
      }
    }
    return changes;
  }

  if (action === 'CREATE' || action === 'IMPORT' || !oldValues) {
    if (!newValues) {
      return [];
    }
    const changes: AuditChangeItem[] = [];
    for (const [key, val] of Object.entries(newValues)) {
      if (shouldIgnore(key) || key === 'deletedAt') {
        continue;
      }
      if (val !== null && val !== undefined && val !== '') {
        changes.push({
          field: key,
          label: formatFieldLabel(key),
          oldValue: null,
          newValue: resolveFieldValue(key, val, lookups),
        });
      }
    }
    return changes;
  }

  if (!newValues) {
    return [];
  }

  const allKeys = new Set([...Object.keys(oldValues), ...Object.keys(newValues)]);
  const changes: AuditChangeItem[] = [];

  for (const key of allKeys) {
    if (shouldIgnore(key)) {
      continue;
    }
    const rawOld = oldValues[key] ?? null;
    const rawNew = newValues[key] ?? null;

    if (key === 'salaryDetails' && action === 'DELETE' && recordType === 'Employee') {
      if (Array.isArray(rawNew) && rawNew.length > 0) {
        const records = rawNew.filter(
          (entry): entry is Record<string, unknown> =>
            Boolean(entry) && typeof entry === 'object'
        );
        const lastSalary =
          records.find((entry) => entry.isCurrent === true) ?? records[0];
        if (lastSalary) {
          changes.push({
            field: 'salaryDetails',
            label: 'Last salary',
            oldValue: null,
            newValue: lastSalary,
          });
        }
      }
      continue;
    }

    if (!areAuditValuesEqual(rawOld, rawNew)) {
      changes.push({
        field: key,
        label: formatFieldLabel(key),
        oldValue: resolveFieldValue(key, rawOld, lookups),
        newValue: resolveFieldValue(key, rawNew, lookups),
      });
    }
  }

  return changes;
}

function mapRawRowToItem(
  row: RawAuditRow,
  lookups: AuditReferenceLookups,
  entityNameOverride?: string
): AuditTrailItem {
  const changedAtIso =
    row.changedAt instanceof Date
      ? row.changedAt.toISOString()
      : new Date(row.changedAt).toISOString();

  const entityName =
    entityNameOverride ??
    resolveEntityName(row.recordType, row.newValues, row.oldValues, row.entityId, lookups);

  return {
    auditId: row.auditId,
    entityId: row.entityId,
    recordType: row.recordType,
    entityName,
    action: row.action,
    actionLabel: getActionLabel(row.action, row.recordType),
    changes: computeAuditChanges(
      row.oldValues,
      row.newValues,
      row.action,
      row.recordType,
      lookups,
      row.sourceTable
    ),
    changedBy: row.changedBy,
    actorName: row.actorName?.trim() || 'System',
    actorEmail: row.actorEmail ?? null,
    changedAt: changedAtIso,
    oldValues: row.oldValues,
    newValues: row.newValues,
  };
}

function buildEmployeeNameMap(rows: RawAuditRow[]): Map<string, string> {
  const nameMap = new Map<string, string>();
  for (const row of rows) {
    if (row.recordType === 'Employee' && row.sourceTable === 'employeesAudit') {
      const snapshot = row.newValues ?? row.oldValues ?? {};
      const fullName =
        typeof snapshot.fullName === 'string' && snapshot.fullName.trim()
          ? snapshot.fullName.trim()
          : typeof snapshot.employeeCode === 'string' && snapshot.employeeCode.trim()
            ? snapshot.employeeCode.trim()
            : null;
      if (fullName && !nameMap.has(row.entityId)) {
        nameMap.set(row.entityId, fullName);
      }
    }
  }
  return nameMap;
}

function matchesSearch(item: AuditTrailItem, search: string): boolean {
  const needle = search.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  const changeText = item.changes
    .map((c) => `${c.field} ${c.label} ${String(c.oldValue ?? '')} ${String(c.newValue ?? '')}`)
    .join(' ');

  const haystack = [
    item.entityName,
    item.entityId,
    item.recordType,
    item.actionLabel,
    item.actorName,
    item.actorEmail ?? '',
    changeText,
  ]
    .join(' ')
    .toLowerCase();

  return haystack.includes(needle);
}

function sortAuditItems(
  items: AuditTrailItem[],
  sortBy: AuditSortBy,
  sortOrder: AuditSortOrder
): AuditTrailItem[] {
  const dir = sortOrder === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    if (sortBy === 'entity') {
      const cmp = a.entityName.localeCompare(b.entityName);
      return cmp !== 0 ? cmp * dir : b.changedAt.localeCompare(a.changedAt);
    }
    if (sortBy === 'action') {
      const cmp = a.actionLabel.localeCompare(b.actionLabel);
      return cmp !== 0 ? cmp * dir : b.changedAt.localeCompare(a.changedAt);
    }
    return a.changedAt.localeCompare(b.changedAt) * dir;
  });
}

function computeSummary(items: AuditTrailItem[]): AuditTrailSummary {
  let employeeEvents = 0;
  let frameworkEvents = 0;
  let softDeletes = 0;

  for (const item of items) {
    if (item.recordType === 'Employee') {
      employeeEvents += 1;
    } else {
      frameworkEvents += 1;
    }
    if (item.action === 'DELETE') {
      softDeletes += 1;
    }
  }

  return {
    totalEvents: items.length,
    employeeEvents,
    frameworkEvents,
    softDeletes,
  };
}

const SUMMARY_FIELD_PRIORITY = [
  'basePay',
  'totalPay',
  'bonus',
  'allowances',
  'orgLevelId',
  'jobTitle',
  'departmentId',
  'locationId',
  'jobGroupId',
  'status',
];

const MONEY_FIELDS = new Set(['basePay', 'bonus', 'allowances', 'totalPay']);

const INTEGER_NUMBER_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

function isBlankAuditValue(value: unknown): value is null | undefined | '' {
  return value === null || value === undefined || value === '';
}

function formatSummaryMoney(value: unknown, currencyCode?: string): string {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return String(value ?? '—');
  }

  if (currencyCode) {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currencyCode,
        maximumFractionDigits: 0,
      }).format(numeric);
    } catch {
      return `${INTEGER_NUMBER_FORMATTER.format(numeric)} ${currencyCode}`;
    }
  }

  return INTEGER_NUMBER_FORMATTER.format(numeric);
}

function formatSummaryFieldValue(
  field: string,
  value: unknown,
  currencyCode?: string
): string {
  if (isBlankAuditValue(value)) {
    return '—';
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (MONEY_FIELDS.has(field)) {
    return formatSummaryMoney(value, currencyCode);
  }
  return String(value);
}

function pickPrimaryChange(changes: AuditChangeItem[]): AuditChangeItem | undefined {
  for (const field of SUMMARY_FIELD_PRIORITY) {
    const match = changes.find((c) => c.field === field);
    if (match) {
      return match;
    }
  }
  return changes[0];
}

export function formatAuditEventSummary(item: AuditTrailItem): string {
  if (item.action === 'DELETE' || item.action === 'IMPORT' || item.action === 'CREATE') {
    return item.actionLabel;
  }

  const primaryChange = pickPrimaryChange(item.changes);
  if (!primaryChange) {
    return item.actionLabel;
  }

  const rawCurrency = item.newValues?.currencyCode ?? item.oldValues?.currencyCode;
  const currencyCode =
    typeof rawCurrency === 'string' && rawCurrency.trim() ? rawCurrency.trim() : undefined;

  const newFormatted = formatSummaryFieldValue(
    primaryChange.field,
    primaryChange.newValue,
    currencyCode
  );

  if (!isBlankAuditValue(primaryChange.oldValue)) {
    const oldFormatted = formatSummaryFieldValue(
      primaryChange.field,
      primaryChange.oldValue,
      currencyCode
    );
    return `${primaryChange.label}: ${oldFormatted} → ${newFormatted}`;
  }

  return `${primaryChange.label}: ${newFormatted}`;
}

export const auditTrailService = {
  async listAuditEvents(query: AuditTrailQuery): Promise<AuditTrailListResponse> {
    let fromDate: Date | undefined;
    let toDate: Date | undefined;

    if (query.days) {
      fromDate = new Date(Date.now() - query.days * 24 * 60 * 60 * 1000);
    } else if (query.from) {
      fromDate = new Date(query.from);
    }

    if (query.to) {
      toDate = new Date(query.to);
    }

    const [rows, lookups] = await Promise.all([
      auditTrailRepository.findEvents({
        recordType: query.recordType,
        action: query.action,
        changedBy: query.changedBy,
        entityId: query.entityId,
        fromDate,
        toDate,
      }),
      auditTrailRepository.loadReferenceLookups(),
    ]);

    const employeeNameMap = buildEmployeeNameMap(rows);

    const mapped = rows.map((row) =>
      mapRawRowToItem(
        row,
        lookups,
        row.recordType === 'Employee' ? employeeNameMap.get(row.entityId) : undefined
      )
    );

    const filtered = query.search ? mapped.filter((item) => matchesSearch(item, query.search!)) : mapped;

    const sortBy = query.sortBy ?? 'changedAt';
    const sortOrder = query.sortOrder ?? 'desc';
    const sorted = sortAuditItems(filtered, sortBy, sortOrder);

    const summary = computeSummary(sorted);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 8;
    const total = sorted.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * pageSize;

    return {
      items: sorted.slice(offset, offset + pageSize),
      pagination: {
        page: safePage,
        pageSize,
        total,
        totalPages,
      },
      summary,
    };
  },

  async getFilterMetadata(): Promise<AuditTrailFiltersResponse> {
    const [actors, rows, lookups] = await Promise.all([
      auditTrailRepository.findDistinctActors(),
      auditTrailRepository.findEvents(),
      auditTrailRepository.loadReferenceLookups(),
    ]);

    const employeeNameMap = buildEmployeeNameMap(rows);
    const entityMap = new Map<string, AuditEntitySummary>();

    for (const row of rows) {
      const key = `${row.recordType}:${row.entityId}`;
      if (!entityMap.has(key)) {
        const entityName =
          (row.recordType === 'Employee' ? employeeNameMap.get(row.entityId) : undefined) ??
          resolveEntityName(row.recordType, row.newValues, row.oldValues, row.entityId, lookups);
        entityMap.set(key, {
          entityId: row.entityId,
          recordType: row.recordType,
          entityName,
        });
      }
    }

    const entities = Array.from(entityMap.values()).sort((a, b) =>
      a.entityName.localeCompare(b.entityName)
    );

    return { actors, entities };
  },

  async getEntityTimeline(
    recordType: AuditRecordType,
    entityId: string,
    sortOrder: AuditSortOrder = 'desc'
  ): Promise<AuditTimelineResponse> {
    const [rows, lookups] = await Promise.all([
      auditTrailRepository.findTimeline(recordType, entityId, sortOrder),
      auditTrailRepository.loadReferenceLookups(),
    ]);

    const employeeNameMap = buildEmployeeNameMap(rows);
    const events = rows.map((row) =>
      mapRawRowToItem(
        row,
        lookups,
        row.recordType === 'Employee' ? employeeNameMap.get(row.entityId) : undefined
      )
    );

    const entityName = events[0]?.entityName ?? entityId;

    return {
      entity: {
        entityId,
        recordType,
        entityName,
      },
      events,
    };
  },

  async formatRawAuditRows(rows: RawAuditRow[]): Promise<AuditTrailItem[]> {
    if (rows.length === 0) {
      return [];
    }

    const lookups = await auditTrailRepository.loadReferenceLookups();
    const employeeNameMap = buildEmployeeNameMap(rows);

    return rows.map((row) =>
      mapRawRowToItem(
        row,
        lookups,
        row.recordType === 'Employee' ? employeeNameMap.get(row.entityId) : undefined
      )
    );
  },
};
