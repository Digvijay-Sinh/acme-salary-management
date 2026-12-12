import { hashPasswordSync } from '../utils/password';
import ExcelJS from 'exceljs';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Currency } from '../models/Currency';
import { Department } from '../models/Department';
import { Employee } from '../models/Employee';
import { EmployeeSalaryDetail } from '../models/EmployeeSalaryDetail';
import { HrEmployee } from '../models/HrEmployee';
import { JobGroup } from '../models/JobGroup';
import { Location } from '../models/Location';
import { OrgLevel } from '../models/OrgLevel';
import { OrgLevelPayBand } from '../models/OrgLevelPayBand';

const mockTx = { id: 'tx-excel-1' };
const mockTransaction = vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx));

const mockHrFindByEmail = vi.fn();
const mockHrFindActiveById = vi.fn();
const mockHrUpdateLastLogin = vi.fn();

const mockEmpFindForExport = vi.fn();
const mockEmpFindExistingCodesAndEmails = vi.fn();
const mockEmpBulkCreate = vi.fn();
const mockSalaryBulkCreate = vi.fn();

const mockDeptFindAll = vi.fn();
const mockOrgLevelFindAll = vi.fn();
const mockJobGroupFindAll = vi.fn();
const mockLocationFindAll = vi.fn();
const mockCurrencyFindAll = vi.fn();
const mockPayBandFindAll = vi.fn();

vi.mock('../config/database', () => ({
  checkDatabaseHealth: vi.fn().mockResolvedValue(true),
  sequelize: {
    transaction: (cb: (tx: unknown) => Promise<unknown>) => mockTransaction(cb),
  },
}));

vi.mock('../repositories/hrEmployee.repository', () => ({
  hrEmployeeRepository: {
    findByEmail: (...args: unknown[]) => mockHrFindByEmail(...args),
    findActiveById: (...args: unknown[]) => mockHrFindActiveById(...args),
    updateLastLogin: (...args: unknown[]) => mockHrUpdateLastLogin(...args),
  },
}));

vi.mock('../repositories/employee.repository', () => ({
  employeeRepository: {
    findDirectory: vi.fn(),
    findById: vi.fn(),
    findByEmployeeCode: vi.fn(),
    findByEmail: vi.fn(),
    createEmployee: vi.fn(),
    updateEmployee: vi.fn(),
    createSalaryDetail: vi.fn(),
    closeSalaryDetail: vi.fn(),
    findForExport: (...args: unknown[]) => mockEmpFindForExport(...args),
    findExistingCodesAndEmails: (...args: unknown[]) =>
      mockEmpFindExistingCodesAndEmails(...args),
    bulkCreateEmployees: (...args: unknown[]) => mockEmpBulkCreate(...args),
    bulkCreateSalaryDetails: (...args: unknown[]) => mockSalaryBulkCreate(...args),
  },
}));

vi.mock('../repositories/department.repository', () => ({
  departmentRepository: {
    findAll: (...args: unknown[]) => mockDeptFindAll(...args),
    findById: vi.fn(),
  },
}));

vi.mock('../repositories/orgLevel.repository', () => ({
  orgLevelRepository: {
    findAll: (...args: unknown[]) => mockOrgLevelFindAll(...args),
    findById: vi.fn(),
  },
}));

vi.mock('../repositories/jobGroup.repository', () => ({
  jobGroupRepository: {
    findAll: (...args: unknown[]) => mockJobGroupFindAll(...args),
    findById: vi.fn(),
  },
}));

vi.mock('../repositories/location.repository', () => ({
  locationRepository: {
    findAll: (...args: unknown[]) => mockLocationFindAll(...args),
    findById: vi.fn(),
  },
}));

vi.mock('../repositories/currency.repository', () => ({
  currencyRepository: {
    findAll: (...args: unknown[]) => mockCurrencyFindAll(...args),
    findByCode: vi.fn(),
  },
}));

vi.mock('../repositories/payBand.repository', () => ({
  payBandRepository: {
    findAll: (...args: unknown[]) => mockPayBandFindAll(...args),
    findByPair: vi.fn(),
  },
}));

import { createApp } from '../app';

const DEPT_ID = '550e8400-e29b-41d4-a716-446655440001';
const ORG_LEVEL_ID = '550e8400-e29b-41d4-a716-446655440002';
const JOB_GROUP_ID = '550e8400-e29b-41d4-a716-446655440003';
const LOCATION_ID = '550e8400-e29b-41d4-a716-446655440004';

function makeHrEmployee(): HrEmployee {
  return {
    id: 'hr-uuid-1',
    fullName: 'Maya Lin',
    email: 'maya.lin@acme.com',
    passwordHash: hashPasswordSync('AcmeHr2026!'),
    isActive: true,
    lastLoginAt: null,
  } as HrEmployee;
}

async function getAccessCookie(app: ReturnType<typeof createApp>): Promise<string> {
  const hrUser = makeHrEmployee();
  mockHrFindByEmail.mockResolvedValue(hrUser);
  mockHrFindActiveById.mockResolvedValue(hrUser);
  mockHrUpdateLastLogin.mockResolvedValue(undefined);

  const loginRes = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'maya.lin@acme.com', password: 'AcmeHr2026!' });

  const setCookies = loginRes.headers['set-cookie'] as unknown as string[] | undefined;
  return setCookies?.map((c) => c.split(';')[0]).join('; ') ?? '';
}

function seedDefaultMasters() {
  mockDeptFindAll.mockResolvedValue([
    { id: DEPT_ID, code: 'ENG', name: 'Engineering' } as Department,
  ]);
  mockOrgLevelFindAll.mockResolvedValue([
    { id: ORG_LEVEL_ID, code: 'P3', name: 'Senior', rankOrder: 3 } as OrgLevel,
  ]);
  mockJobGroupFindAll.mockResolvedValue([
    { id: JOB_GROUP_ID, code: 'SWE', name: 'Software Engineering' } as JobGroup,
  ]);
  mockLocationFindAll.mockResolvedValue([
    {
      id: LOCATION_ID,
      country: 'India',
      currencyCode: 'INR',
      payMultiplier: '0.4500',
    } as Location,
  ]);
  mockCurrencyFindAll.mockResolvedValue([
    { code: 'USD', name: 'US Dollar', symbol: '$', usdExchangeRate: '1.000000' } as Currency,
    { code: 'INR', name: 'Indian Rupee', symbol: '₹', usdExchangeRate: '83.500000' } as Currency,
  ]);
  mockPayBandFindAll.mockResolvedValue([
    {
      id: 'pb-1',
      orgLevelId: ORG_LEVEL_ID,
      jobGroupId: JOB_GROUP_ID,
      minBasePayUsd: '100000.00',
      midBasePayUsd: '120000.00',
      maxBasePayUsd: '140000.00',
    } as OrgLevelPayBand,
  ]);
}

async function buildWorkbookBuffer(
  rows: Array<Record<string, unknown>>,
  sheetName = 'Employees'
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName);
  ws.columns = [
    { header: 'employeeCode', key: 'employeeCode' },
    { header: 'fullName', key: 'fullName' },
    { header: 'email', key: 'email' },
    { header: 'jobTitle', key: 'jobTitle' },
    { header: 'department', key: 'department' },
    { header: 'orgLevel', key: 'orgLevel' },
    { header: 'jobGroup', key: 'jobGroup' },
    { header: 'location', key: 'location' },
    { header: 'joinedAt', key: 'joinedAt' },
    { header: 'currencyCode', key: 'currencyCode' },
    { header: 'basePay', key: 'basePay' },
    { header: 'bonus', key: 'bonus' },
    { header: 'allowances', key: 'allowances' },
  ];
  for (const row of rows) {
    ws.addRow(row);
  }
  const ab = await wb.xlsx.writeBuffer();
  return Buffer.from(ab);
}

function binaryParser(
  res: request.Response,
  callback: (err: Error | null, body: Buffer) => void
) {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(chunk));
  res.on('end', () => callback(null, Buffer.concat(chunks)));
  res.on('error', (err: Error) => callback(err, Buffer.alloc(0)));
}

describe('Employee Excel Import/Export API', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
    seedDefaultMasters();
    mockEmpFindExistingCodesAndEmails.mockResolvedValue({
      codes: new Set(['acm-existing']),
      emails: new Set(['existing@acme.com']),
    });
  });

  it('requires authentication for template, import, and export routes', async () => {
    const [tplRes, impRes, expRes] = await Promise.all([
      request(app).get('/api/v1/employees/import/template'),
      request(app).post('/api/v1/employees/import'),
      request(app).get('/api/v1/employees/export'),
    ]);

    expect(tplRes.status).toBe(401);
    expect(impRes.status).toBe(401);
    expect(expRes.status).toBe(401);
  });

  it('GET /api/v1/employees/import/template downloads .xlsx with Employees headers and 5 Reference sheets', async () => {
    const cookie = await getAccessCookie(app);

    const res = await request(app)
      .get('/api/v1/employees/import/template')
      .set('Cookie', cookie)
      .buffer(true)
      .parse(binaryParser);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    expect(res.headers['content-disposition']).toContain('acme-employees-import-template.xlsx');

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(res.body);

    const sheetNames = wb.worksheets.map((ws) => ws.name);
    expect(sheetNames).toEqual([
      'Employees',
      'Departments',
      'OrgLevels',
      'JobGroups',
      'Locations',
      'Currencies',
    ]);

    const empHeaders = wb.getWorksheet('Employees')?.getRow(1).values as unknown[];
    expect(empHeaders.slice(1)).toEqual([
      'employeeCode',
      'fullName',
      'email',
      'jobTitle',
      'department',
      'orgLevel',
      'jobGroup',
      'location',
      'joinedAt',
      'currencyCode',
      'basePay',
      'bonus',
      'allowances',
    ]);

    expect(wb.getWorksheet('Departments')?.getRow(2).values).toContain('ENG');
    expect(wb.getWorksheet('Locations')?.getRow(2).values).toContain('India');
    expect(wb.getWorksheet('Currencies')?.getRow(2).values).toContain('USD');
  });

  it('POST /api/v1/employees/import rejects non-.xlsx files and missing files', async () => {
    const cookie = await getAccessCookie(app);

    const noFileRes = await request(app)
      .post('/api/v1/employees/import')
      .set('Cookie', cookie);
    expect(noFileRes.status).toBe(400);
    expect(noFileRes.body.code).toBe('IMPORT_FILE_REQUIRED');

    const csvRes = await request(app)
      .post('/api/v1/employees/import')
      .set('Cookie', cookie)
      .attach('file', Buffer.from('a,b,c\n1,2,3'), {
        filename: 'employees.csv',
        contentType: 'text/csv',
      });
    expect(csvRes.status).toBe(400);
    expect(csvRes.body.code).toBe('INVALID_FILE_TYPE');
  });

  it('POST /api/v1/employees/import aborts with zero DB writes when any row fails validation', async () => {
    const cookie = await getAccessCookie(app);
    const buffer = await buildWorkbookBuffer([
      {
        employeeCode: 'ACM-1001',
        fullName: 'Aarav Mehta',
        email: 'aarav@acme.com',
        department: 'ENG',
        orgLevel: 'P3',
        jobGroup: 'SWE',
        location: 'India',
        joinedAt: '2026-01-15',
        currencyCode: 'INR',
        basePay: 4200000,
      },
      {
        employeeCode: 'ACM-EXISTING',
        fullName: 'Duplicate User',
        email: 'existing@acme.com',
        department: 'UNKNOWN_DEPT',
        orgLevel: 'P3',
        jobGroup: 'SWE',
        location: 'India',
        joinedAt: '2026-02-30',
        currencyCode: 'XYZ',
        basePay: -45000,
      },
    ]);

    const res = await request(app)
      .post('/api/v1/employees/import')
      .set('Cookie', cookie)
      .attach('file', buffer, {
        filename: 'batch.xlsx',
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('IMPORT_VALIDATION_FAILED');
    expect(res.body.importedCount).toBe(0);
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rowNumber: 3, field: 'employeeCode' }),
        expect.objectContaining({ rowNumber: 3, field: 'email' }),
        expect.objectContaining({ rowNumber: 3, field: 'department' }),
        expect.objectContaining({ rowNumber: 3, field: 'joinedAt' }),
        expect.objectContaining({ rowNumber: 3, field: 'currencyCode' }),
        expect.objectContaining({ rowNumber: 3, field: 'basePay' }),
      ])
    );
    expect(mockTransaction).not.toHaveBeenCalled();
    expect(mockEmpBulkCreate).not.toHaveBeenCalled();
    expect(mockSalaryBulkCreate).not.toHaveBeenCalled();
  });

  it('POST /api/v1/employees/import creates all employees and salary records atomically with IMPORT audit action', async () => {
    const cookie = await getAccessCookie(app);
    mockEmpBulkCreate.mockResolvedValue([
      { id: 'emp-new-1' } as Employee,
      { id: 'emp-new-2' } as Employee,
    ]);
    mockSalaryBulkCreate.mockResolvedValue([]);

    const buffer = await buildWorkbookBuffer([
      {
        employeeCode: 'ACM-2001',
        fullName: 'Priya Nair',
        email: 'Priya.Nair@acme.com',
        jobTitle: 'Staff Engineer',
        department: 'engineering',
        orgLevel: 'senior',
        jobGroup: 'software engineering',
        location: 'india',
        joinedAt: '2026-03-01',
        currencyCode: 'inr',
        basePay: 5000000,
        bonus: 250000,
        allowances: 100000,
      },
      {
        employeeCode: 'ACM-2002',
        fullName: 'Minimal User',
        department: 'ENG',
        orgLevel: 'P3',
        jobGroup: 'SWE',
        location: 'India',
        currencyCode: 'INR',
        basePay: 3000000,
      },
    ]);

    const res = await request(app)
      .post('/api/v1/employees/import')
      .set('Cookie', cookie)
      .attach('file', buffer, {
        filename: 'valid-batch.xlsx',
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });

    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({ importedCount: 2 });
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockEmpBulkCreate).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          employeeCode: 'ACM-2001',
          email: 'priya.nair@acme.com',
          departmentId: DEPT_ID,
          orgLevelId: ORG_LEVEL_ID,
          jobGroupId: JOB_GROUP_ID,
          locationId: LOCATION_ID,
          status: 'ACTIVE',
        }),
      ]),
      mockTx,
      { auditAction: 'IMPORT' }
    );
    expect(mockSalaryBulkCreate).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          employeeId: 'emp-new-1',
          currencyCode: 'INR',
          basePay: '5000000.00',
          bonus: '250000.00',
          allowances: '100000.00',
          isCurrent: true,
        }),
        expect.objectContaining({
          employeeId: 'emp-new-2',
          bonus: '0.00',
          allowances: '0.00',
        }),
      ]),
      mockTx,
      { auditAction: 'IMPORT' }
    );
  });

  it('GET /api/v1/employees/export respects scope=filtered vs scope=all and returns computed columns', async () => {
    const cookie = await getAccessCookie(app);

    const sampleEmployee = {
      id: 'emp-exp-1',
      employeeCode: 'ACM-3001',
      fullName: 'Rohan Kapoor',
      email: 'rohan@acme.com',
      jobTitle: 'Senior Engineer',
      departmentId: DEPT_ID,
      orgLevelId: ORG_LEVEL_ID,
      jobGroupId: JOB_GROUP_ID,
      locationId: LOCATION_ID,
      status: 'ACTIVE',
      joinedAt: '2025-01-10',
      leftAt: null,
      department: { id: DEPT_ID, code: 'ENG', name: 'Engineering' },
      orgLevel: { id: ORG_LEVEL_ID, code: 'P3', name: 'Senior', rankOrder: 3 },
      jobGroup: { id: JOB_GROUP_ID, code: 'SWE', name: 'Software Engineering' },
      location: {
        id: LOCATION_ID,
        country: 'India',
        payMultiplier: '0.4500',
        currencyCode: 'INR',
        currency: { code: 'INR', name: 'Indian Rupee', symbol: '₹', usdExchangeRate: '83.500000' },
      },
      salaryDetails: [
        {
          id: 'sal-1',
          employeeId: 'emp-exp-1',
          currencyCode: 'INR',
          basePay: '4000000.00',
          bonus: '200000.00',
          allowances: '100000.00',
          totalPay: '4300000.00',
          isCurrent: true,
          effectiveFrom: '2025-01-10',
          effectiveTo: null,
          currency: { code: 'INR', name: 'Indian Rupee', symbol: '₹', usdExchangeRate: '83.500000' },
          createdAt: new Date(),
          updatedAt: new Date(),
        } as EmployeeSalaryDetail,
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    } as unknown as Employee;

    mockEmpFindForExport.mockResolvedValue([sampleEmployee]);

    const filteredRes = await request(app)
      .get('/api/v1/employees/export?scope=filtered&country=India&band=WITHIN&page=2&pageSize=10')
      .set('Cookie', cookie)
      .buffer(true)
      .parse(binaryParser);

    expect(filteredRes.status).toBe(200);
    expect(mockEmpFindForExport).toHaveBeenCalledWith(
      expect.objectContaining({
        country: 'India',
        band: 'WITHIN',
        status: 'ACTIVE',
      })
    );

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(filteredRes.body);
    const sheet = wb.getWorksheet('Employees');
    expect(sheet).toBeDefined();
    const headers = (sheet?.getRow(1).values as unknown[]).slice(1);
    expect(headers).toContain('totalPay');
    expect(headers).toContain('status');
    expect(headers).toContain('bandStatus');
    expect(headers).toContain('leftAt');

    const row2 = sheet?.getRow(2).values as unknown[];
    expect(row2).toContain('ACM-3001');
    expect(row2).toContain(4300000);
    expect(row2).toContain('WITHIN');

    mockEmpFindForExport.mockClear();
    const allRes = await request(app)
      .get('/api/v1/employees/export?scope=all&country=India&band=BELOW')
      .set('Cookie', cookie)
      .buffer(true)
      .parse(binaryParser);

    expect(allRes.status).toBe(200);
    expect(mockEmpFindForExport).toHaveBeenCalledWith({
      status: 'ALL',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
  });
});
