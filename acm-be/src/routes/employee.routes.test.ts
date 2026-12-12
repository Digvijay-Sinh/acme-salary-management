import { hashPasswordSync } from '../utils/password';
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

const mockTx = { id: 'tx-employee-http-1' };
const mockTransaction = vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb(mockTx));

const mockHrFindByEmail = vi.fn();
const mockHrFindActiveById = vi.fn();
const mockHrUpdateLastLogin = vi.fn();

const mockEmpFindDirectory = vi.fn();
const mockEmpFindById = vi.fn();
const mockEmpFindByCode = vi.fn();
const mockEmpFindByEmail = vi.fn();
const mockEmpCreate = vi.fn();
const mockEmpUpdate = vi.fn();
const mockSalaryCreate = vi.fn();
const mockSalaryClose = vi.fn();

const mockDeptFindById = vi.fn();
const mockOrgLevelFindById = vi.fn();
const mockJobGroupFindById = vi.fn();
const mockLocationFindById = vi.fn();
const mockCurrencyFindByCode = vi.fn();
const mockPayBandFindAll = vi.fn();
const mockPayBandFindByPair = vi.fn();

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
    findDirectory: (...args: unknown[]) => mockEmpFindDirectory(...args),
    findById: (...args: unknown[]) => mockEmpFindById(...args),
    findByEmployeeCode: (...args: unknown[]) => mockEmpFindByCode(...args),
    findByEmail: (...args: unknown[]) => mockEmpFindByEmail(...args),
    createEmployee: (...args: unknown[]) => mockEmpCreate(...args),
    updateEmployee: (...args: unknown[]) => mockEmpUpdate(...args),
    createSalaryDetail: (...args: unknown[]) => mockSalaryCreate(...args),
    closeSalaryDetail: (...args: unknown[]) => mockSalaryClose(...args),
  },
}));

vi.mock('../repositories/department.repository', () => ({
  departmentRepository: {
    findById: (...args: unknown[]) => mockDeptFindById(...args),
  },
}));

vi.mock('../repositories/orgLevel.repository', () => ({
  orgLevelRepository: {
    findById: (...args: unknown[]) => mockOrgLevelFindById(...args),
  },
}));

vi.mock('../repositories/jobGroup.repository', () => ({
  jobGroupRepository: {
    findById: (...args: unknown[]) => mockJobGroupFindById(...args),
  },
}));

vi.mock('../repositories/location.repository', () => ({
  locationRepository: {
    findById: (...args: unknown[]) => mockLocationFindById(...args),
  },
}));

vi.mock('../repositories/currency.repository', () => ({
  currencyRepository: {
    findByCode: (...args: unknown[]) => mockCurrencyFindByCode(...args),
  },
}));

vi.mock('../repositories/payBand.repository', () => ({
  payBandRepository: {
    findAll: (...args: unknown[]) => mockPayBandFindAll(...args),
    findByPair: (...args: unknown[]) => mockPayBandFindByPair(...args),
  },
}));

import { createApp } from '../app';

const DEPT_ID = '550e8400-e29b-41d4-a716-446655440001';
const ORG_LEVEL_ID = '550e8400-e29b-41d4-a716-446655440002';
const JOB_GROUP_ID = '550e8400-e29b-41d4-a716-446655440003';
const LOCATION_ID = '550e8400-e29b-41d4-a716-446655440004';
const EMPLOYEE_ID = '550e8400-e29b-41d4-a716-446655440005';
const SALARY_ID = '550e8400-e29b-41d4-a716-446655440006';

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

function makeSalaryDetail(
  overrides: Partial<EmployeeSalaryDetail> = {}
): EmployeeSalaryDetail {
  return {
    id: SALARY_ID,
    employeeId: EMPLOYEE_ID,
    currencyCode: 'EUR',
    basePay: '80000.00',
    bonus: '8000.00',
    allowances: '5000.00',
    totalPay: '93000.00',
    isCurrent: true,
    effectiveFrom: '2026-12-01',
    effectiveTo: null,
    createdAt: new Date('2026-12-01T10:00:00.000Z'),
    updatedAt: new Date('2026-12-01T10:00:00.000Z'),
    ...overrides,
  } as EmployeeSalaryDetail;
}

function makeEmployee(overrides: Partial<Employee> = {}): Employee {
  return {
    id: EMPLOYEE_ID,
    employeeCode: 'ACM-8842',
    fullName: 'Clara Lindqvist',
    email: 'clara.lindqvist@acme.com',
    jobTitle: 'Senior Product Designer',
    departmentId: DEPT_ID,
    orgLevelId: ORG_LEVEL_ID,
    jobGroupId: JOB_GROUP_ID,
    locationId: LOCATION_ID,
    status: 'ACTIVE',
    joinedAt: '2026-12-01',
    leftAt: null,
    department: { id: DEPT_ID, code: 'PROD', name: 'Product' } as Department,
    orgLevel: { id: ORG_LEVEL_ID, code: 'P3', name: 'Senior Specialist', rankOrder: 3 } as OrgLevel,
    jobGroup: { id: JOB_GROUP_ID, code: 'PROD', name: 'Product & Design' } as JobGroup,
    location: {
      id: LOCATION_ID,
      country: 'Germany',
      payMultiplier: '1.0000',
      currencyCode: 'EUR',
      currency: {
        code: 'EUR',
        name: 'Euro',
        symbol: '€',
        usdExchangeRate: '0.920000',
      } as Currency,
    } as Location,
    salaryDetails: [makeSalaryDetail()],
    createdAt: new Date('2026-12-01T10:00:00.000Z'),
    updatedAt: new Date('2026-12-01T10:00:00.000Z'),
    ...overrides,
  } as Employee;
}

function makePayBand(): OrgLevelPayBand {
  return {
    id: '550e8400-e29b-41d4-a716-446655440010',
    orgLevelId: ORG_LEVEL_ID,
    jobGroupId: JOB_GROUP_ID,
    minBasePayUsd: '80000.00',
    midBasePayUsd: '95000.00',
    maxBasePayUsd: '110000.00',
  } as OrgLevelPayBand;
}

async function signInAgent(app: ReturnType<typeof createApp>) {
  const hrEmployee = makeHrEmployee();
  mockHrFindByEmail.mockResolvedValue(hrEmployee);
  mockHrUpdateLastLogin.mockResolvedValue(undefined);
  mockHrFindActiveById.mockResolvedValue(hrEmployee);

  const agent = request.agent(app);
  await agent
    .post('/api/v1/auth/login')
    .send({ email: 'maya.lin@acme.com', password: 'AcmeHr2026!' })
    .expect(200);

  return agent;
}

describe('Employee lifecycle HTTP routes (/api/v1/employees)', () => {
  const validCreateBody = {
    employeeCode: 'ACM-8842',
    fullName: 'Clara Lindqvist',
    email: 'clara.lindqvist@acme.com',
    jobTitle: 'Senior Product Designer',
    departmentId: DEPT_ID,
    orgLevelId: ORG_LEVEL_ID,
    jobGroupId: JOB_GROUP_ID,
    locationId: LOCATION_ID,
    joinedAt: '2026-12-01',
    currencyCode: 'EUR',
    basePay: 80000,
    bonus: 8000,
    allowances: 5000,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockDeptFindById.mockResolvedValue({ id: DEPT_ID, code: 'PROD', name: 'Product' });
    mockOrgLevelFindById.mockResolvedValue({ id: ORG_LEVEL_ID, code: 'P3', name: 'Senior Specialist', rankOrder: 3 });
    mockJobGroupFindById.mockResolvedValue({ id: JOB_GROUP_ID, code: 'PROD', name: 'Product & Design' });
    mockLocationFindById.mockResolvedValue({ id: LOCATION_ID, country: 'Germany', payMultiplier: '1.0000', currencyCode: 'EUR' });
    mockCurrencyFindByCode.mockResolvedValue({ code: 'EUR', name: 'Euro', symbol: '€', usdExchangeRate: '0.920000' });
    mockEmpFindByCode.mockResolvedValue(null);
    mockEmpFindByEmail.mockResolvedValue(null);
    mockPayBandFindAll.mockResolvedValue([makePayBand()]);
    mockPayBandFindByPair.mockResolvedValue(makePayBand());
  });

  it('requires authentication on /api/v1/employees', async () => {
    const app = createApp();
    await request(app).get('/api/v1/employees').expect(401);
  });

  it('lists employees with computed localPayBand, bandStatus, pagination, and summary', async () => {
    const app = createApp();
    const agent = await signInAgent(app);
    // localMin = 80000 * 0.92 = 73600, localMid = 87400, localMax = 101200; basePay 80000 -> WITHIN
    mockEmpFindDirectory.mockResolvedValue({
      employees: [makeEmployee()],
      summary: {
        activeCount: 9582,
        leftCount: 418,
        bandCounts: { all: 1, within: 1, below: 0, above: 0 },
      },
    });

    const res = await agent
      .get('/api/v1/employees?search=elena&country=Germany&band=within&page=1&pageSize=25')
      .expect(200);
    expect(mockEmpFindDirectory).toHaveBeenCalledWith(
      expect.objectContaining({
        search: 'elena',
        country: 'Germany',
        band: 'WITHIN',
        status: 'ACTIVE',
        page: 1,
        pageSize: 25,
      })
    );
    expect(res.body.data.employees).toHaveLength(1);
    expect(res.body.data.employees[0]).toMatchObject({
      employeeCode: 'ACM-8842',
      bandStatus: 'WITHIN',
      localPayBand: { localMin: 73600, localMid: 87400, localMax: 101200 },
      currentSalary: { totalPay: 93000 },
    });
    expect(res.body.data.pagination).toEqual({
      page: 1,
      pageSize: 25,
      totalCount: 1,
      totalPages: 1,
    });
    expect(res.body.data.summary).toEqual({
      activeCount: 9582,
      leftCount: 418,
      bandCounts: { all: 1, within: 1, below: 0, above: 0 },
    });
  });

  it('creates an employee and initial salary detail in one transaction and returns 201', async () => {
    const app = createApp();
    const agent = await signInAgent(app);

    mockEmpCreate.mockResolvedValue({ id: EMPLOYEE_ID } as Employee);
    mockSalaryCreate.mockResolvedValue(makeSalaryDetail());
    mockEmpFindById.mockResolvedValue(makeEmployee());

    const res = await agent
      .post('/api/v1/employees')
      .send(validCreateBody)
      .expect(201);

    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockEmpCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        employeeCode: 'ACM-8842',
        status: 'ACTIVE',
      }),
      mockTx
    );
    expect(mockSalaryCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        employeeId: EMPLOYEE_ID,
        basePay: '80000.00',
        bonus: '8000.00',
        allowances: '5000.00',
        isCurrent: true,
      }),
      mockTx
    );
    expect(res.body.data.employee.bandStatus).toBe('WITHIN');
    expect(res.body.data.employee.currentSalary.totalPay).toBe(93000);
  });

  it('returns bandStatus: null when no pay band is configured for (orgLevelId, jobGroupId)', async () => {
    const app = createApp();
    const agent = await signInAgent(app);

    mockPayBandFindByPair.mockResolvedValue(null);
    mockEmpCreate.mockResolvedValue({ id: EMPLOYEE_ID } as Employee);
    mockSalaryCreate.mockResolvedValue(makeSalaryDetail());
    mockEmpFindById.mockResolvedValue(makeEmployee());

    const res = await agent
      .post('/api/v1/employees')
      .send(validCreateBody)
      .expect(201);

    expect(res.body.data.employee.localPayBand).toBeNull();
    expect(res.body.data.employee.bandStatus).toBeNull();
  });

  it('rejects negative salary with 400 Bad Request', async () => {
    const app = createApp();
    const agent = await signInAgent(app);

    await agent
      .post('/api/v1/employees')
      .send({ ...validCreateBody, basePay: -100 })
      .expect(400);
  });

  it('rejects invalid currencyCode or unknown master IDs with 404', async () => {
    const app = createApp();
    const agent = await signInAgent(app);

    mockCurrencyFindByCode.mockResolvedValue(null);
    const currencyRes = await agent
      .post('/api/v1/employees')
      .send({ ...validCreateBody, currencyCode: 'XYZ' })
      .expect(404);
    expect(currencyRes.body.code).toBe('CURRENCY_NOT_FOUND');

    mockCurrencyFindByCode.mockResolvedValue({ code: 'EUR' });
    mockDeptFindById.mockResolvedValue(null);
    const deptRes = await agent
      .post('/api/v1/employees')
      .send(validCreateBody)
      .expect(404);
    expect(deptRes.body.code).toBe('DEPARTMENT_NOT_FOUND');
  });

  it('rejects duplicate employeeCode and duplicate email with 409 Conflict', async () => {
    const app = createApp();
    const agent = await signInAgent(app);

    mockEmpFindByCode.mockResolvedValue({ id: 'other-id', employeeCode: 'ACM-8842' });
    const codeRes = await agent
      .post('/api/v1/employees')
      .send(validCreateBody)
      .expect(409);
    expect(codeRes.body.code).toBe('EMPLOYEE_CODE_CONFLICT');

    mockEmpFindByCode.mockResolvedValue(null);
    mockEmpFindByEmail.mockResolvedValue({ id: 'other-id', email: 'clara.lindqvist@acme.com' });
    const emailRes = await agent
      .post('/api/v1/employees')
      .send(validCreateBody)
      .expect(409);
    expect(emailRes.body.code).toBe('EMPLOYEE_EMAIL_CONFLICT');
  });

  it('leaves salary detail untouched on PATCH when only profile fields change', async () => {
    const app = createApp();
    const agent = await signInAgent(app);

    const existing = makeEmployee();
    mockEmpFindById.mockResolvedValue(existing);
    mockEmpUpdate.mockResolvedValue(existing);

    await agent
      .patch(`/api/v1/employees/${EMPLOYEE_ID}`)
      .send({ fullName: 'Clara Lindqvist-Meyer', basePay: 80000 })
      .expect(200);

    expect(mockEmpUpdate).toHaveBeenCalledTimes(1);
    expect(mockSalaryClose).not.toHaveBeenCalled();
    expect(mockSalaryCreate).not.toHaveBeenCalled();
  });

  it('versions salary detail on PATCH when compensation fields change', async () => {
    const app = createApp();
    const agent = await signInAgent(app);

    const existingSalary = makeSalaryDetail();
    const existing = makeEmployee({ salaryDetails: [existingSalary] });
    mockEmpFindById.mockResolvedValue(existing);
    mockSalaryClose.mockResolvedValue(existingSalary);
    mockSalaryCreate.mockResolvedValue(makeSalaryDetail({ basePay: '110000.00' }));

    await agent
      .patch(`/api/v1/employees/${EMPLOYEE_ID}`)
      .send({ basePay: 110000 })
      .expect(200);

    expect(mockSalaryClose).toHaveBeenCalledWith(
      existingSalary,
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      mockTx
    );
    expect(mockSalaryCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        employeeId: EMPLOYEE_ID,
        basePay: '110000.00',
        isCurrent: true,
      }),
      mockTx
    );
  });

  it('marks employee as LEFT on DELETE without deleting salary history, and blocks further edits/deletes with 409', async () => {
    const app = createApp();
    const agent = await signInAgent(app);

    const activeEmployee = makeEmployee({ status: 'ACTIVE', leftAt: null });
    const leftEmployee = makeEmployee({ status: 'LEFT', leftAt: '2026-12-08' });

    mockEmpFindById
      .mockResolvedValueOnce(activeEmployee)
      .mockResolvedValueOnce(leftEmployee);
    mockEmpUpdate.mockResolvedValue(leftEmployee);

    const deleteRes = await agent
      .delete(`/api/v1/employees/${EMPLOYEE_ID}`)
      .expect(200);

    expect(mockEmpUpdate).toHaveBeenCalledWith(
      activeEmployee,
      expect.objectContaining({ status: 'LEFT' }),
      mockTx,
      { auditAction: 'DELETE' }
    );
    expect(mockSalaryClose).not.toHaveBeenCalled();
    expect(deleteRes.body.data.employee.status).toBe('LEFT');

    mockEmpFindById.mockResolvedValue(leftEmployee);
    const patchRes = await agent
      .patch(`/api/v1/employees/${EMPLOYEE_ID}`)
      .send({ fullName: 'Blocked Edit' })
      .expect(409);
    expect(patchRes.body.code).toBe('EMPLOYEE_ALREADY_LEFT');

    const repeatDeleteRes = await agent
      .delete(`/api/v1/employees/${EMPLOYEE_ID}`)
      .expect(409);
    expect(repeatDeleteRes.body.code).toBe('EMPLOYEE_ALREADY_LEFT');
  });
});
