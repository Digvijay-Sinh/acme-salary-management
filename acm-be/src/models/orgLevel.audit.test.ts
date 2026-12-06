import { Transaction } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestContext } from '../utils/requestContext';
import { BaseAuditModel } from './auditModelFactory';
import { OrgLevel, OrgLevelAudit } from './index';

type HookRunner<T> = {
  runHooks(hookName: string, instance: T, options: Record<string, unknown>): Promise<void>;
};

describe('OrgLevel audit hooks', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('records OrgLevelAudit on CREATE, UPDATE, and DELETE inside the caller transaction with changedBy', async () => {
    const createAuditSpy = vi
      .spyOn(OrgLevelAudit, 'create')
      .mockResolvedValue({} as BaseAuditModel);
    const tx = { id: 'tx-org-audit' } as unknown as Transaction;

    const instance = OrgLevel.build({
      id: '550e8400-e29b-41d4-a716-446655440000',
      code: 'IC4',
      name: 'Senior Engineer',
      rankOrder: 4,
    });

    await requestContext.run({ requestId: 'req-1', userId: 'hr-user-1' }, async () => {
      await (OrgLevel as unknown as HookRunner<OrgLevel>).runHooks('afterCreate', instance, {
        transaction: tx,
      });

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440000',
          action: 'CREATE',
          changedBy: 'hr-user-1',
          oldValues: null,
          newValues: expect.objectContaining({ code: 'IC4', name: 'Senior Engineer', rankOrder: 4 }),
        }),
        { transaction: tx }
      );

      instance.set('name', 'Staff Engineer');
      await (OrgLevel as unknown as HookRunner<OrgLevel>).runHooks('afterUpdate', instance, {
        transaction: tx,
      });

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440000',
          action: 'UPDATE',
          changedBy: 'hr-user-1',
          oldValues: expect.objectContaining({ name: 'Senior Engineer' }),
          newValues: expect.objectContaining({ name: 'Staff Engineer' }),
        }),
        { transaction: tx }
      );

      await (OrgLevel as unknown as HookRunner<OrgLevel>).runHooks('afterDestroy', instance, {
        transaction: tx,
      });

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440000',
          action: 'DELETE',
          changedBy: 'hr-user-1',
          oldValues: expect.objectContaining({ code: 'IC4', name: 'Senior Engineer' }),
          newValues: null,
        }),
        { transaction: tx }
      );
    });
  });
});
