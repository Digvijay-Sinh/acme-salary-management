import { Transaction } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestContext } from '../utils/requestContext';
import { BaseAuditModel } from './auditModelFactory';
import { JobGroup, JobGroupAudit } from './index';

type HookRunner<T> = {
  runHooks(hookName: string, instance: T, options: Record<string, unknown>): Promise<void>;
};

describe('JobGroup audit hooks', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('records JobGroupAudit on CREATE, UPDATE, and DELETE inside the caller transaction with changedBy', async () => {
    const createAuditSpy = vi
      .spyOn(JobGroupAudit, 'create')
      .mockResolvedValue({} as BaseAuditModel);
    const tx = { id: 'tx-job-group-audit' } as unknown as Transaction;

    const instance = JobGroup.build({
      id: '550e8400-e29b-41d4-a716-446655440010',
      code: 'ENG',
      name: 'Engineering',
      description: 'Software engineering roles',
    });

    await requestContext.run({ requestId: 'req-2', userId: 'hr-user-1' }, async () => {
      await (JobGroup as unknown as HookRunner<JobGroup>).runHooks('afterCreate', instance, {
        transaction: tx,
      });

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440010',
          action: 'CREATE',
          changedBy: 'hr-user-1',
          oldValues: null,
          newValues: expect.objectContaining({ code: 'ENG', name: 'Engineering' }),
        }),
        { transaction: tx }
      );

      instance.set('name', 'Core Engineering');
      await (JobGroup as unknown as HookRunner<JobGroup>).runHooks('afterUpdate', instance, {
        transaction: tx,
      });

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440010',
          action: 'UPDATE',
          changedBy: 'hr-user-1',
          oldValues: expect.objectContaining({ name: 'Engineering' }),
          newValues: expect.objectContaining({ name: 'Core Engineering' }),
        }),
        { transaction: tx }
      );

      await (JobGroup as unknown as HookRunner<JobGroup>).runHooks('afterDestroy', instance, {
        transaction: tx,
      });

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440010',
          action: 'DELETE',
          changedBy: 'hr-user-1',
          oldValues: expect.objectContaining({ code: 'ENG', name: 'Engineering' }),
          newValues: null,
        }),
        { transaction: tx }
      );
    });
  });
});
