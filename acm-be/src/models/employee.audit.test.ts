import { Transaction } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestContext } from '../utils/requestContext';
import { BaseAuditModel } from './auditModelFactory';
import {
  Employee,
  EmployeeAudit,
  EmployeeSalaryDetail,
  EmployeeSalaryDetailAudit,
} from './index';

type HookRunner<T> = {
  runHooks(hookName: string, instance: T, options: Record<string, unknown>): Promise<void>;
};

describe('Employee and EmployeeSalaryDetail audit hooks', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('records EmployeeAudit on CREATE, UPDATE, and DELETE action override inside caller transaction', async () => {
    const createAuditSpy = vi
      .spyOn(EmployeeAudit, 'create')
      .mockResolvedValue({} as BaseAuditModel);
    const tx = { id: 'tx-emp-audit' } as unknown as Transaction;

    const instance = Employee.build({
      id: '550e8400-e29b-41d4-a716-446655440005',
      employeeCode: 'ACM-8842',
      fullName: 'Clara Lindqvist',
      email: 'clara.lindqvist@acme.com',
      jobTitle: 'Senior Product Designer',
      departmentId: '550e8400-e29b-41d4-a716-446655440001',
      orgLevelId: '550e8400-e29b-41d4-a716-446655440002',
      jobGroupId: '550e8400-e29b-41d4-a716-446655440003',
      locationId: '550e8400-e29b-41d4-a716-446655440004',
      status: 'ACTIVE',
      joinedAt: '2026-12-01',
      leftAt: null,
    });

    await requestContext.run({ requestId: 'req-emp-1', userId: 'hr-user-1' }, async () => {
      await (Employee as unknown as HookRunner<Employee>).runHooks(
        'afterCreate',
        instance,
        { transaction: tx }
      );

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440005',
          action: 'CREATE',
          changedBy: 'hr-user-1',
          oldValues: null,
          newValues: expect.objectContaining({
            employeeCode: 'ACM-8842',
            jobTitle: 'Senior Product Designer',
            status: 'ACTIVE',
          }),
        }),
        { transaction: tx }
      );

      instance.set('jobTitle', 'Staff Product Designer');
      await (Employee as unknown as HookRunner<Employee>).runHooks(
        'afterUpdate',
        instance,
        { transaction: tx }
      );

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          action: 'UPDATE',
          oldValues: expect.objectContaining({ jobTitle: 'Senior Product Designer' }),
          newValues: expect.objectContaining({ jobTitle: 'Staff Product Designer' }),
        }),
        { transaction: tx }
      );

      instance.set('status', 'LEFT');
      instance.set('leftAt', '2026-12-08');
      await (Employee as unknown as HookRunner<Employee>).runHooks(
        'afterUpdate',
        instance,
        { transaction: tx, auditAction: 'DELETE' }
      );

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          action: 'DELETE',
          oldValues: expect.objectContaining({ status: 'ACTIVE' }),
          newValues: expect.objectContaining({ status: 'LEFT', leftAt: '2026-12-08' }),
        }),
        { transaction: tx }
      );
    });
  });

  it('computes totalPay and records EmployeeSalaryDetailAudit on CREATE and UPDATE', async () => {
    const createAuditSpy = vi
      .spyOn(EmployeeSalaryDetailAudit, 'create')
      .mockResolvedValue({} as BaseAuditModel);
    const tx = { id: 'tx-sal-audit' } as unknown as Transaction;

    const salary = EmployeeSalaryDetail.build({
      id: '550e8400-e29b-41d4-a716-446655440006',
      employeeId: '550e8400-e29b-41d4-a716-446655440005',
      currencyCode: 'EUR',
      basePay: '80000.00',
      bonus: '8000.00',
      allowances: '5000.00',
      isCurrent: true,
      effectiveFrom: '2026-12-01',
      effectiveTo: null,
    });

    await (EmployeeSalaryDetail as unknown as HookRunner<EmployeeSalaryDetail>).runHooks(
      'beforeValidate',
      salary,
      {}
    );
    expect(salary.totalPay).toBe('93000.00');

    await requestContext.run({ requestId: 'req-sal-1', userId: 'hr-user-1' }, async () => {
      await (EmployeeSalaryDetail as unknown as HookRunner<EmployeeSalaryDetail>).runHooks(
        'afterCreate',
        salary,
        { transaction: tx }
      );

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440006',
          action: 'CREATE',
          changedBy: 'hr-user-1',
          newValues: expect.objectContaining({ totalPay: '93000.00', isCurrent: true }),
        }),
        { transaction: tx }
      );

      salary.set('isCurrent', false);
      salary.set('effectiveTo', '2026-12-08');
      await (EmployeeSalaryDetail as unknown as HookRunner<EmployeeSalaryDetail>).runHooks(
        'afterUpdate',
        salary,
        { transaction: tx }
      );

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          action: 'UPDATE',
          oldValues: expect.objectContaining({ isCurrent: true }),
          newValues: expect.objectContaining({ isCurrent: false, effectiveTo: '2026-12-08' }),
        }),
        { transaction: tx }
      );
    });
  });
});
