import { Transaction } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestContext } from '../utils/requestContext';
import { BaseAuditModel } from './auditModelFactory';
import { OrgLevelPayBand, OrgLevelPayBandAudit } from './index';

type HookRunner<T> = {
  runHooks(hookName: string, instance: T, options: Record<string, unknown>): Promise<void>;
};

describe('OrgLevelPayBand audit hooks', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('records OrgLevelPayBandAudit on CREATE, UPDATE, and DELETE inside caller transaction with changedBy', async () => {
    const createAuditSpy = vi
      .spyOn(OrgLevelPayBandAudit, 'create')
      .mockResolvedValue({} as BaseAuditModel);
    const tx = { id: 'tx-pay-band-audit' } as unknown as Transaction;

    const instance = OrgLevelPayBand.build({
      id: '550e8400-e29b-41d4-a716-446655440003',
      orgLevelId: '550e8400-e29b-41d4-a716-446655440001',
      jobGroupId: '550e8400-e29b-41d4-a716-446655440002',
      minBasePayUsd: '100000.00',
      midBasePayUsd: '125000.00',
      maxBasePayUsd: '150000.00',
    });

    await requestContext.run({ requestId: 'req-1', userId: 'hr-user-1' }, async () => {
      await (OrgLevelPayBand as unknown as HookRunner<OrgLevelPayBand>).runHooks(
        'afterCreate',
        instance,
        { transaction: tx }
      );

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440003',
          action: 'CREATE',
          changedBy: 'hr-user-1',
          oldValues: null,
          newValues: expect.objectContaining({
            minBasePayUsd: '100000.00',
            midBasePayUsd: '125000.00',
            maxBasePayUsd: '150000.00',
          }),
        }),
        { transaction: tx }
      );

      instance.set('midBasePayUsd', '130000.00');
      await (OrgLevelPayBand as unknown as HookRunner<OrgLevelPayBand>).runHooks(
        'afterUpdate',
        instance,
        { transaction: tx }
      );

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440003',
          action: 'UPDATE',
          changedBy: 'hr-user-1',
          oldValues: expect.objectContaining({ midBasePayUsd: '125000.00' }),
          newValues: expect.objectContaining({ midBasePayUsd: '130000.00' }),
        }),
        { transaction: tx }
      );

      await (OrgLevelPayBand as unknown as HookRunner<OrgLevelPayBand>).runHooks(
        'afterDestroy',
        instance,
        { transaction: tx }
      );

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440003',
          action: 'DELETE',
          changedBy: 'hr-user-1',
          oldValues: expect.objectContaining({
            minBasePayUsd: '100000.00',
            maxBasePayUsd: '150000.00',
          }),
          newValues: null,
        }),
        { transaction: tx }
      );
    });
  });
});
