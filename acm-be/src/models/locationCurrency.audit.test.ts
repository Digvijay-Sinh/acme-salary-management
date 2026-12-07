import { Transaction } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestContext } from '../utils/requestContext';
import { BaseAuditModel } from './auditModelFactory';
import { Currency, CurrencyAudit, Location, LocationAudit } from './index';

type HookRunner<T> = {
  runHooks(hookName: string, instance: T, options: Record<string, unknown>): Promise<void>;
};

describe('Location and Currency audit hooks', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('records LocationAudit on CREATE, UPDATE, and DELETE inside caller transaction', async () => {
    const createAuditSpy = vi
      .spyOn(LocationAudit, 'create')
      .mockResolvedValue({} as BaseAuditModel);
    const tx = { id: 'tx-location-audit' } as unknown as Transaction;

    const instance = Location.build({
      id: '550e8400-e29b-41d4-a716-446655440020',
      country: 'India',
      payMultiplier: '0.4500',
      currencyCode: 'INR',
    });

    await requestContext.run({ requestId: 'req-loc', userId: 'hr-user-1' }, async () => {
      await (Location as unknown as HookRunner<Location>).runHooks('afterCreate', instance, {
        transaction: tx,
      });

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440020',
          action: 'CREATE',
          changedBy: 'hr-user-1',
          oldValues: null,
          newValues: expect.objectContaining({ country: 'India', currencyCode: 'INR' }),
        }),
        { transaction: tx }
      );

      instance.set('payMultiplier', '0.5000');
      await (Location as unknown as HookRunner<Location>).runHooks('afterUpdate', instance, {
        transaction: tx,
      });

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440020',
          action: 'UPDATE',
          changedBy: 'hr-user-1',
          oldValues: expect.objectContaining({ payMultiplier: '0.4500' }),
          newValues: expect.objectContaining({ payMultiplier: '0.5000' }),
        }),
        { transaction: tx }
      );

      await (Location as unknown as HookRunner<Location>).runHooks('afterDestroy', instance, {
        transaction: tx,
      });

      expect(createAuditSpy).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          entityId: '550e8400-e29b-41d4-a716-446655440020',
          action: 'DELETE',
          changedBy: 'hr-user-1',
          newValues: null,
        }),
        { transaction: tx }
      );
    });
  });

  it('records CurrencyAudit on UPDATE inside caller transaction with code as entityId', async () => {
    const createAuditSpy = vi
      .spyOn(CurrencyAudit, 'create')
      .mockResolvedValue({} as BaseAuditModel);
    const tx = { id: 'tx-currency-audit' } as unknown as Transaction;

    const instance = Currency.build({
      code: 'INR',
      name: 'Indian Rupee',
      symbol: '₹',
      usdExchangeRate: '83.500000',
    });

    await requestContext.run({ requestId: 'req-cur', userId: 'hr-user-1' }, async () => {
      instance.set('usdExchangeRate', '84.250000');
      await (Currency as unknown as HookRunner<Currency>).runHooks('afterUpdate', instance, {
        transaction: tx,
      });

      expect(createAuditSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          entityId: 'INR',
          action: 'UPDATE',
          changedBy: 'hr-user-1',
          oldValues: expect.objectContaining({ usdExchangeRate: '83.500000' }),
          newValues: expect.objectContaining({ usdExchangeRate: '84.250000' }),
        }),
        { transaction: tx }
      );
    });
  });
});
