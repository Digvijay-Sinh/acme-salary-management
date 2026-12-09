import ExcelJS from 'exceljs';
import { sequelize } from '../config/database';
import { BadRequestError } from '../errors';
import { currencyRepository } from '../repositories/currency.repository';
import { departmentRepository } from '../repositories/department.repository';
import {
  CreateSalaryDetailRecord,
  employeeRepository,
} from '../repositories/employee.repository';
import { jobGroupRepository } from '../repositories/jobGroup.repository';
import { locationRepository } from '../repositories/location.repository';
import { orgLevelRepository } from '../repositories/orgLevel.repository';
import { payBandRepository } from '../repositories/payBand.repository';
import { BulkImportResult, ExportEmployeesQuery } from '../types/employee.types';
import { toEmployeeDto } from './employee.mapper';
import {
  asTrimmedString,
  ParsedSheetRow,
  validateImportRows,
} from './employeeImportValidator';

const MAX_IMPORT_ROWS = 10_000;

export const TEMPLATE_COLUMNS = [
  { header: 'employeeCode', key: 'employeeCode', width: 16 },
  { header: 'fullName', key: 'fullName', width: 26 },
  { header: 'email', key: 'email', width: 30 },
  { header: 'jobTitle', key: 'jobTitle', width: 26 },
  { header: 'department', key: 'department', width: 18 },
  { header: 'orgLevel', key: 'orgLevel', width: 14 },
  { header: 'jobGroup', key: 'jobGroup', width: 18 },
  { header: 'location', key: 'location', width: 18 },
  { header: 'joinedAt', key: 'joinedAt', width: 14 },
  { header: 'currencyCode', key: 'currencyCode', width: 14 },
  { header: 'basePay', key: 'basePay', width: 14 },
  { header: 'bonus', key: 'bonus', width: 14 },
  { header: 'allowances', key: 'allowances', width: 14 },
] as const;

export const EXPORT_COLUMNS = [
  ...TEMPLATE_COLUMNS,
  { header: 'totalPay', key: 'totalPay', width: 14 },
  { header: 'status', key: 'status', width: 12 },
  { header: 'bandStatus', key: 'bandStatus', width: 14 },
  { header: 'leftAt', key: 'leftAt', width: 14 },
] as const;

const REQUIRED_HEADERS = [
  'employeeCode',
  'fullName',
  'department',
  'orgLevel',
  'jobGroup',
  'location',
  'currencyCode',
  'basePay',
] as const;

function styleHeaderRow(sheet: ExcelJS.Worksheet): void {
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF3F4F6' },
  };
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
}

function unwrapCellValue(cell: ExcelJS.Cell): unknown {
  const val = cell.value;
  if (val === null || val === undefined) return null;
  if (val instanceof Date || typeof val !== 'object') return val;
  if ('richText' in val && Array.isArray(val.richText)) {
    return val.richText.map((part) => part.text).join('');
  }
  if ('result' in val) return val.result ?? null;
  if ('text' in val) return val.text;
  return String(val);
}

function extractSheetRows(worksheet: ExcelJS.Worksheet): ParsedSheetRow[] {
  const headerRow = worksheet.getRow(1);
  const headerMap = new Map<string, number>();

  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const headerName = asTrimmedString(unwrapCellValue(cell));
    if (headerName) {
      headerMap.set(headerName.toLowerCase(), colNumber);
    }
  });

  const missingHeaders = REQUIRED_HEADERS.filter(
    (header) => !headerMap.has(header.toLowerCase())
  );
  if (missingHeaders.length > 0) {
    throw new BadRequestError(
      `Missing required column headers in Employees sheet: ${missingHeaders.join(', ')}`,
      'INVALID_IMPORT_HEADERS'
    );
  }

  const rows: ParsedSheetRow[] = [];
  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);
    const values: Record<string, unknown> = {};
    let hasAnyValue = false;

    for (const col of TEMPLATE_COLUMNS) {
      const colIndex = headerMap.get(col.header.toLowerCase());
      const cellValue = colIndex ? unwrapCellValue(row.getCell(colIndex)) : null;
      values[col.key] = cellValue;
      if (asTrimmedString(cellValue) !== '') {
        hasAnyValue = true;
      }
    }

    if (hasAnyValue) {
      rows.push({ rowNumber, values });
      if (rows.length > MAX_IMPORT_ROWS) {
        throw new BadRequestError(
          `Import file exceeds the maximum limit of ${MAX_IMPORT_ROWS.toLocaleString()} data rows`,
          'IMPORT_ROW_LIMIT_EXCEEDED'
        );
      }
    }
  }

  return rows;
}

export const employeeExcelService = {
  async generateImportTemplate(): Promise<Buffer> {
    const [departments, orgLevels, jobGroups, locations, currencies] = await Promise.all([
      departmentRepository.findAll(undefined, 10000, 0),
      orgLevelRepository.findAll(undefined, 10000, 0),
      jobGroupRepository.findAll(undefined, 10000, 0),
      locationRepository.findAll(undefined, 10000, 0),
      currencyRepository.findAll(10000, 0),
    ]);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'ACME Pay';
    workbook.created = new Date();

    const employeesSheet = workbook.addWorksheet('Employees');
    employeesSheet.columns = TEMPLATE_COLUMNS.map((c) => ({ ...c }));
    styleHeaderRow(employeesSheet);

    const deptSheet = workbook.addWorksheet('Departments');
    deptSheet.columns = [
      { header: 'code', key: 'code', width: 16 },
      { header: 'name', key: 'name', width: 28 },
    ];
    styleHeaderRow(deptSheet);
    for (const dept of departments) {
      deptSheet.addRow({ code: dept.code, name: dept.name });
    }

    const levelSheet = workbook.addWorksheet('OrgLevels');
    levelSheet.columns = [
      { header: 'code', key: 'code', width: 14 },
      { header: 'name', key: 'name', width: 26 },
      { header: 'rankOrder', key: 'rankOrder', width: 14 },
    ];
    styleHeaderRow(levelSheet);
    for (const level of orgLevels) {
      levelSheet.addRow({ code: level.code, name: level.name, rankOrder: level.rankOrder });
    }

    const jobGroupSheet = workbook.addWorksheet('JobGroups');
    jobGroupSheet.columns = [
      { header: 'code', key: 'code', width: 18 },
      { header: 'name', key: 'name', width: 28 },
    ];
    styleHeaderRow(jobGroupSheet);
    for (const group of jobGroups) {
      jobGroupSheet.addRow({ code: group.code, name: group.name });
    }

    const locationSheet = workbook.addWorksheet('Locations');
    locationSheet.columns = [
      { header: 'country', key: 'country', width: 22 },
      { header: 'currencyCode', key: 'currencyCode', width: 14 },
      { header: 'payMultiplier', key: 'payMultiplier', width: 16 },
    ];
    styleHeaderRow(locationSheet);
    for (const loc of locations) {
      locationSheet.addRow({
        country: loc.country,
        currencyCode: loc.currencyCode,
        payMultiplier: Number(loc.payMultiplier),
      });
    }

    const currencySheet = workbook.addWorksheet('Currencies');
    currencySheet.columns = [
      { header: 'code', key: 'code', width: 12 },
      { header: 'name', key: 'name', width: 24 },
      { header: 'symbol', key: 'symbol', width: 10 },
      { header: 'usdExchangeRate', key: 'usdExchangeRate', width: 18 },
    ];
    styleHeaderRow(currencySheet);
    for (const cur of currencies) {
      currencySheet.addRow({
        code: cur.code,
        name: cur.name,
        symbol: cur.symbol,
        usdExchangeRate: Number(cur.usdExchangeRate),
      });
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  },

  async importEmployeesFromWorkbook(buffer: Buffer): Promise<BulkImportResult> {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
    } catch {
      throw new BadRequestError(
        'Unable to read .xlsx file. Please upload a valid Excel workbook.',
        'INVALID_XLSX_WORKBOOK'
      );
    }

    const sheet =
      workbook.getWorksheet('Employees') ??
      (workbook.worksheets.length === 1 ? workbook.worksheets[0] : undefined);

    if (!sheet) {
      throw new BadRequestError(
        'Missing "Employees" worksheet in uploaded workbook',
        'MISSING_EMPLOYEES_SHEET'
      );
    }

    const rows = extractSheetRows(sheet);
    if (rows.length === 0) {
      throw new BadRequestError(
        'The uploaded spreadsheet contains no employee rows',
        'EMPTY_IMPORT_FILE'
      );
    }

    const candidateCodes = rows.map((r) => asTrimmedString(r.values.employeeCode)).filter(Boolean);
    const candidateEmails = rows.map((r) => asTrimmedString(r.values.email)).filter(Boolean);

    const [departments, orgLevels, jobGroups, locations, currencies, existing] =
      await Promise.all([
        departmentRepository.findAll(undefined, 10000, 0),
        orgLevelRepository.findAll(undefined, 10000, 0),
        jobGroupRepository.findAll(undefined, 10000, 0),
        locationRepository.findAll(undefined, 10000, 0),
        currencyRepository.findAll(10000, 0),
        employeeRepository.findExistingCodesAndEmails(candidateCodes, candidateEmails),
      ]);

    const { errors, validRows } = validateImportRows(rows, {
      departments,
      orgLevels,
      jobGroups,
      locations,
      currencies,
      existingCodes: existing.codes,
      existingEmails: existing.emails,
    });

    if (errors.length > 0) {
      const errorRowCount = new Set(errors.map((e) => e.rowNumber)).size;
      const noun = errorRowCount === 1 ? 'row needs' : 'rows need';
      throw new BadRequestError(
        `0 rows imported — ${errorRowCount} ${noun} attention`,
        'IMPORT_VALIDATION_FAILED',
        errors
      );
    }

    await sequelize.transaction(async (transaction) => {
      const createdEmployees = await employeeRepository.bulkCreateEmployees(
        validRows.map((row) => row.employee),
        transaction,
        { auditAction: 'IMPORT' }
      );

      const salaryRecords: CreateSalaryDetailRecord[] = createdEmployees.map((emp, index) => {
        const source = validRows[index];
        return {
          employeeId: emp.id,
          currencyCode: source.currencyCode,
          basePay: source.basePay,
          bonus: source.bonus,
          allowances: source.allowances,
          isCurrent: true,
          effectiveFrom: source.effectiveFrom,
          effectiveTo: null,
        };
      });

      await employeeRepository.bulkCreateSalaryDetails(salaryRecords, transaction, {
        auditAction: 'IMPORT',
      });
    });

    return { importedCount: validRows.length };
  },

  async exportEmployeesWorkbook(
    query: ExportEmployeesQuery = {}
  ): Promise<{ buffer: Buffer; filename: string }> {
    const scope = query.scope ?? 'filtered';
    const effectiveQuery =
      scope === 'all'
        ? { status: 'ALL' as const, sortBy: 'createdAt' as const, sortOrder: 'desc' as const }
        : query;

    const [employees, payBands] = await Promise.all([
      employeeRepository.findForExport(effectiveQuery),
      payBandRepository.findAll({ limit: 10000, offset: 0 }),
    ]);

    const bandByPair = new Map(
      payBands.map((band) => [`${band.orgLevelId}:${band.jobGroupId}`, band])
    );

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'ACME Pay';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Employees');
    sheet.columns = EXPORT_COLUMNS.map((c) => ({ ...c }));
    styleHeaderRow(sheet);

    for (const emp of employees) {
      const dto = toEmployeeDto(
        emp,
        bandByPair.get(`${emp.orgLevelId}:${emp.jobGroupId}`),
        false
      );
      sheet.addRow({
        employeeCode: dto.employeeCode,
        fullName: dto.fullName,
        email: dto.email ?? '',
        jobTitle: dto.jobTitle ?? '',
        department: dto.department?.code ?? '',
        orgLevel: dto.orgLevel?.code ?? '',
        jobGroup: dto.jobGroup?.code ?? '',
        location: dto.location?.country ?? '',
        joinedAt: dto.joinedAt ?? '',
        currencyCode: dto.currentSalary?.currencyCode ?? dto.location?.currencyCode ?? '',
        basePay: dto.currentSalary?.basePay ?? 0,
        bonus: dto.currentSalary?.bonus ?? 0,
        allowances: dto.currentSalary?.allowances ?? 0,
        totalPay: dto.currentSalary?.totalPay ?? 0,
        status: dto.status,
        bandStatus: dto.bandStatus ?? '',
        leftAt: dto.leftAt ?? '',
      });
    }

    const today = new Date().toISOString().slice(0, 10);
    const filename =
      scope === 'all'
        ? `acme-employees-all-${today}.xlsx`
        : `acme-employees-filtered-${today}.xlsx`;

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return { buffer: Buffer.from(arrayBuffer), filename };
  },
};
