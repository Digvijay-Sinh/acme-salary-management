import { Currency } from '../models/Currency';
import { Department } from '../models/Department';
import { JobGroup } from '../models/JobGroup';
import { Location } from '../models/Location';
import { OrgLevel } from '../models/OrgLevel';
import { CreateEmployeeRecord } from '../repositories/employee.repository';
import { ImportRowError } from '../types/employee.types';
import { hasMaxDecimalPlaces } from '../validators/common.validator';

const MAX_PAY_AMOUNT = 999_999_999_999.99;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ParsedSheetRow {
  rowNumber: number;
  values: Record<string, unknown>;
}

export interface ValidatedImportRow {
  employee: CreateEmployeeRecord;
  currencyCode: string;
  basePay: string;
  bonus: string;
  allowances: string;
  effectiveFrom: string;
}

export interface ImportValidationContext {
  departments: Department[];
  orgLevels: OrgLevel[];
  jobGroups: JobGroup[];
  locations: Location[];
  currencies: Currency[];
  existingCodes: Set<string>;
  existingEmails: Set<string>;
}

export function asTrimmedString(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
  }
  return String(value).trim();
}

function isValidIsoDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function parseDateValue(value: unknown): { valid: boolean; isoDate: string | null } {
  if (value === null || value === undefined || value === '') {
    return { valid: true, isoDate: null };
  }
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      return { valid: false, isoDate: null };
    }
    return { valid: true, isoDate: value.toISOString().slice(0, 10) };
  }
  const text = asTrimmedString(value);
  if (!text) {
    return { valid: true, isoDate: null };
  }
  return isValidIsoDateOnly(text)
    ? { valid: true, isoDate: text }
    : { valid: false, isoDate: null };
}

function parsePayValue(
  value: unknown,
  label: string,
  required: boolean
): { valid: boolean; amount: number; reason?: string } {
  const raw = asTrimmedString(value);
  if (raw === '') {
    return required
      ? { valid: false, amount: 0, reason: `${label} is required` }
      : { valid: true, amount: 0 };
  }

  const normalized = typeof value === 'number' ? value : Number(raw.replace(/,/g, ''));
  if (!Number.isFinite(normalized)) {
    return { valid: false, amount: 0, reason: `${label} must be a valid number` };
  }
  if (normalized < 0) {
    return { valid: false, amount: 0, reason: `${label} cannot be negative (${raw})` };
  }
  if (normalized > MAX_PAY_AMOUNT) {
    return { valid: false, amount: 0, reason: `${label} exceeds the maximum allowed amount` };
  }
  if (!hasMaxDecimalPlaces(normalized, 2)) {
    return { valid: false, amount: 0, reason: `${label} can have at most 2 decimal places` };
  }

  return { valid: true, amount: normalized };
}

function buildLookupMap<T extends { id: string }>(
  items: T[],
  getKeys: (item: T) => string[]
): Map<string, string> {
  const map = new Map<string, string>();
  for (const item of items) {
    for (const key of getKeys(item)) {
      map.set(key.trim().toLowerCase(), item.id);
    }
  }
  return map;
}

export function validateImportRows(
  rows: ParsedSheetRow[],
  context: ImportValidationContext
): { errors: ImportRowError[]; validRows: ValidatedImportRow[] } {
  const deptByKey = buildLookupMap(context.departments, (d) => [d.code, d.name]);
  const levelByKey = buildLookupMap(context.orgLevels, (l) => [l.code, l.name]);
  const groupByKey = buildLookupMap(context.jobGroups, (g) => [g.code, g.name]);
  const locationByCountry = buildLookupMap(context.locations, (loc) => [loc.country]);
  const currencyCodes = new Set(
    context.currencies.map((cur) => cur.code.trim().toUpperCase())
  );

  const seenCodes = new Map<string, number>();
  const seenEmails = new Map<string, number>();
  const errors: ImportRowError[] = [];
  const validRows: ValidatedImportRow[] = [];
  const todayUtc = new Date().toISOString().slice(0, 10);

  for (const { rowNumber, values } of rows) {
    const rowErrors: ImportRowError[] = [];

    const employeeCode = asTrimmedString(values.employeeCode);
    if (!employeeCode) {
      rowErrors.push({ rowNumber, field: 'employeeCode', reason: 'Employee ID is required' });
    } else if (employeeCode.length > 50) {
      rowErrors.push({
        rowNumber,
        field: 'employeeCode',
        reason: 'Employee ID must be 50 characters or fewer',
      });
    } else {
      const codeKey = employeeCode.toLowerCase();
      if (context.existingCodes.has(codeKey)) {
        rowErrors.push({
          rowNumber,
          field: 'employeeCode',
          reason: `Duplicate employee ID (${employeeCode} already exists)`,
        });
      } else if (seenCodes.has(codeKey)) {
        rowErrors.push({
          rowNumber,
          field: 'employeeCode',
          reason: `Duplicate employee ID in file (${employeeCode} also at row ${seenCodes.get(codeKey)})`,
        });
      } else {
        seenCodes.set(codeKey, rowNumber);
      }
    }

    const fullName = asTrimmedString(values.fullName);
    if (!fullName) {
      rowErrors.push({ rowNumber, field: 'fullName', reason: 'Full name is required' });
    } else if (fullName.length > 150) {
      rowErrors.push({
        rowNumber,
        field: 'fullName',
        reason: 'Full name must be 150 characters or fewer',
      });
    }

    const rawEmail = asTrimmedString(values.email);
    let email: string | null = null;
    if (rawEmail) {
      if (rawEmail.length > 255) {
        rowErrors.push({
          rowNumber,
          field: 'email',
          reason: 'Work email must be 255 characters or fewer',
        });
      } else if (!EMAIL_REGEX.test(rawEmail)) {
        rowErrors.push({
          rowNumber,
          field: 'email',
          reason: `Invalid work email "${rawEmail}"`,
        });
      } else {
        const emailKey = rawEmail.toLowerCase();
        if (context.existingEmails.has(emailKey)) {
          rowErrors.push({
            rowNumber,
            field: 'email',
            reason: `Duplicate work email (${emailKey} already exists)`,
          });
        } else if (seenEmails.has(emailKey)) {
          rowErrors.push({
            rowNumber,
            field: 'email',
            reason: `Duplicate work email in file (${emailKey} also at row ${seenEmails.get(emailKey)})`,
          });
        } else {
          seenEmails.set(emailKey, rowNumber);
          email = emailKey;
        }
      }
    }

    const rawJobTitle = asTrimmedString(values.jobTitle);
    if (rawJobTitle.length > 150) {
      rowErrors.push({
        rowNumber,
        field: 'jobTitle',
        reason: 'Job title must be 150 characters or fewer',
      });
    }

    const deptRaw = asTrimmedString(values.department);
    const departmentId = deptRaw ? deptByKey.get(deptRaw.toLowerCase()) : undefined;
    if (!deptRaw) {
      rowErrors.push({ rowNumber, field: 'department', reason: 'Department is required' });
    } else if (!departmentId) {
      rowErrors.push({ rowNumber, field: 'department', reason: `Unknown department "${deptRaw}"` });
    }

    const levelRaw = asTrimmedString(values.orgLevel);
    const orgLevelId = levelRaw ? levelByKey.get(levelRaw.toLowerCase()) : undefined;
    if (!levelRaw) {
      rowErrors.push({ rowNumber, field: 'orgLevel', reason: 'Org level is required' });
    } else if (!orgLevelId) {
      rowErrors.push({ rowNumber, field: 'orgLevel', reason: `Unknown org level "${levelRaw}"` });
    }

    const groupRaw = asTrimmedString(values.jobGroup);
    const jobGroupId = groupRaw ? groupByKey.get(groupRaw.toLowerCase()) : undefined;
    if (!groupRaw) {
      rowErrors.push({ rowNumber, field: 'jobGroup', reason: 'Job group is required' });
    } else if (!jobGroupId) {
      rowErrors.push({ rowNumber, field: 'jobGroup', reason: `Unknown job group "${groupRaw}"` });
    }

    const locRaw = asTrimmedString(values.location);
    const locationId = locRaw ? locationByCountry.get(locRaw.toLowerCase()) : undefined;
    if (!locRaw) {
      rowErrors.push({ rowNumber, field: 'location', reason: 'Location is required' });
    } else if (!locationId) {
      rowErrors.push({ rowNumber, field: 'location', reason: `Unknown location "${locRaw}"` });
    }

    const joinedAtParsed = parseDateValue(values.joinedAt);
    if (!joinedAtParsed.valid) {
      rowErrors.push({
        rowNumber,
        field: 'joinedAt',
        reason: 'Start date must be a valid YYYY-MM-DD date',
      });
    }

    const currencyRaw = asTrimmedString(values.currencyCode).toUpperCase();
    if (!currencyRaw) {
      rowErrors.push({ rowNumber, field: 'currencyCode', reason: 'Currency code is required' });
    } else if (!currencyCodes.has(currencyRaw)) {
      rowErrors.push({
        rowNumber,
        field: 'currencyCode',
        reason: `Unknown currency code "${currencyRaw}"`,
      });
    }

    const basePayParsed = parsePayValue(values.basePay, 'Base salary', true);
    if (!basePayParsed.valid) {
      rowErrors.push({ rowNumber, field: 'basePay', reason: basePayParsed.reason ?? 'Invalid base salary' });
    }

    const bonusParsed = parsePayValue(values.bonus, 'Annual bonus', false);
    if (!bonusParsed.valid) {
      rowErrors.push({ rowNumber, field: 'bonus', reason: bonusParsed.reason ?? 'Invalid annual bonus' });
    }

    const allowancesParsed = parsePayValue(values.allowances, 'Allowances', false);
    if (!allowancesParsed.valid) {
      rowErrors.push({
        rowNumber,
        field: 'allowances',
        reason: allowancesParsed.reason ?? 'Invalid allowances',
      });
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
    } else if (departmentId && orgLevelId && jobGroupId && locationId) {
      validRows.push({
        employee: {
          employeeCode,
          fullName,
          email,
          jobTitle: rawJobTitle || null,
          departmentId,
          orgLevelId,
          jobGroupId,
          locationId,
          status: 'ACTIVE',
          joinedAt: joinedAtParsed.isoDate,
        },
        currencyCode: currencyRaw,
        basePay: basePayParsed.amount.toFixed(2),
        bonus: bonusParsed.amount.toFixed(2),
        allowances: allowancesParsed.amount.toFixed(2),
        effectiveFrom: joinedAtParsed.isoDate ?? todayUtc,
      });
    }
  }

  return { errors, validRows };
}
