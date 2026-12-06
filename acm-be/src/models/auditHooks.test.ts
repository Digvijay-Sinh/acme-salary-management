import { DataTypes, Model, ModelStatic, Sequelize, Transaction } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestContext } from '../utils/requestContext';
import { registerAuditHooks } from './auditHooks';
import { createAuditModel } from './auditModelFactory';

class TestOrgLevel extends Model {
  declare id: string;
  declare code: string;
  declare name: string;
  declare rankOrder: number;
  declare createdAt: Date;
  declare updatedAt: Date;
  declare deletedAt: Date | null;
}

class TestCurrency extends Model {
  declare code: string;
  declare name: string;
  declare symbol: string;
  declare usdExchangeRate: string;
  declare createdAt: Date;
  declare updatedAt: Date;
  declare deletedAt: Date | null;
}

class TestHrEmployee extends Model {
  declare id: string;
  declare fullName: string;
  declare email: string;
  declare passwordHash: string;
  declare isActive: boolean;
  declare createdAt: Date;
  declare updatedAt: Date;
  declare deletedAt: Date | null;
}

type HookRunner<T extends Model> = {
  runHooks(hookName: string, instance: T, options: Record<string, unknown>): Promise<void>;
};

async function triggerHook<T extends Model>(
  model: ModelStatic<T>,
  hookName: 'afterCreate' | 'afterUpdate' | 'afterDestroy',
  instance: T,
  options: Record<string, unknown>
): Promise<void> {
  await (model as unknown as HookRunner<T>).runHooks(hookName, instance, options);
}

describe('registerAuditHooks', () => {
  const sequelize = new Sequelize('postgres://localhost:5432/acm_test', {
    dialect: 'postgres',
    logging: false,
  });

  TestOrgLevel.init(
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      code: { type: DataTypes.STRING(20), allowNull: false },
      name: { type: DataTypes.STRING(100), allowNull: false },
      rankOrder: { type: DataTypes.INTEGER, allowNull: false },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      deletedAt: { type: DataTypes.DATE, allowNull: true },
    },
    { sequelize, modelName: 'TestOrgLevel', tableName: 'orgLevels', paranoid: true }
  );

  TestCurrency.init(
    {
      code: { type: DataTypes.CHAR(3), primaryKey: true },
      name: { type: DataTypes.STRING(100), allowNull: false },
      symbol: { type: DataTypes.STRING(10), allowNull: false },
      usdExchangeRate: { type: DataTypes.DECIMAL(12, 6), allowNull: false },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      deletedAt: { type: DataTypes.DATE, allowNull: true },
    },
    { sequelize, modelName: 'TestCurrency', tableName: 'currencies', paranoid: true }
  );

  TestHrEmployee.init(
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      fullName: { type: DataTypes.STRING(150), allowNull: false },
      email: { type: DataTypes.STRING(255), allowNull: false },
      passwordHash: { type: DataTypes.STRING(255), allowNull: false },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
      deletedAt: { type: DataTypes.DATE, allowNull: true },
    },
    { sequelize, modelName: 'TestHrEmployee', tableName: 'hrEmployees', paranoid: true }
  );

  const TestOrgLevelAudit = createAuditModel(sequelize, {
    modelName: 'TestOrgLevelAudit',
    tableName: 'orgLevelsAudit',
    entityTable: 'orgLevels',
  });

  const TestCurrencyAudit = createAuditModel(sequelize, {
    modelName: 'TestCurrencyAudit',
    tableName: 'currenciesAudit',
    entityTable: 'currencies',
    entityKey: 'code',
    entityIdType: 'CHAR3',
  });

  const TestHrEmployeeAudit = createAuditModel(sequelize, {
    modelName: 'TestHrEmployeeAudit',
    tableName: 'hrEmployeesAudit',
    entityTable: 'hrEmployees',
  });

  registerAuditHooks(TestOrgLevel, TestOrgLevelAudit);
  registerAuditHooks(TestCurrency, TestCurrencyAudit);
  registerAuditHooks(TestHrEmployee, TestHrEmployeeAudit, {
    excludeFields: ['passwordHash'],
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('writes CREATE audit row inside caller transaction with changedBy from requestContext', async () => {
    const createAuditSpy = vi
      .spyOn(TestOrgLevelAudit, 'create')
      .mockResolvedValue({} as never);
    const fakeTx = { id: 'tx-1' } as unknown as Transaction;
    const now = new Date('2026-12-06T10:00:00.000Z');

    const instance = TestOrgLevel.build({
      id: '11111111-1111-1111-1111-111111111111',
      code: 'IC4',
      name: 'Senior Engineer',
      rankOrder: 4,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });

    await requestContext.run(
      { requestId: 'req-1', userId: '99999999-9999-9999-9999-999999999999' },
      async () => {
        await triggerHook(TestOrgLevel, 'afterCreate', instance, {
          transaction: fakeTx,
        });
      }
    );

    expect(createAuditSpy).toHaveBeenCalledTimes(1);
    expect(createAuditSpy).toHaveBeenCalledWith(
      {
        entityId: '11111111-1111-1111-1111-111111111111',
        action: 'CREATE',
        oldValues: null,
        newValues: {
          id: '11111111-1111-1111-1111-111111111111',
          code: 'IC4',
          name: 'Senior Engineer',
          rankOrder: 4,
          createdAt: '2026-12-06T10:00:00.000Z',
          updatedAt: '2026-12-06T10:00:00.000Z',
          deletedAt: null,
        },
        changedBy: '99999999-9999-9999-9999-999999999999',
      },
      { transaction: fakeTx }
    );
  });

  it('supports auditAction override (IMPORT) and null changedBy outside requestContext', async () => {
    const createAuditSpy = vi
      .spyOn(TestCurrencyAudit, 'create')
      .mockResolvedValue({} as never);
    const now = new Date('2026-12-06T10:00:00.000Z');

    const instance = TestCurrency.build({
      code: 'GBP',
      name: 'British Pound',
      symbol: '£',
      usdExchangeRate: '0.790000',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });

    await triggerHook(TestCurrency, 'afterCreate', instance, {
      auditAction: 'IMPORT',
    });

    expect(createAuditSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        entityId: 'GBP',
        action: 'IMPORT',
        oldValues: null,
        changedBy: null,
      }),
      { transaction: undefined }
    );
  });

  it('writes UPDATE audit row with oldValues and newValues snapshots', async () => {
    const createAuditSpy = vi
      .spyOn(TestOrgLevelAudit, 'create')
      .mockResolvedValue({} as never);
    const fakeTx = { id: 'tx-2' } as unknown as Transaction;
    const now = new Date('2026-12-06T10:00:00.000Z');

    const instance = TestOrgLevel.build(
      {
        id: '11111111-1111-1111-1111-111111111111',
        code: 'IC4',
        name: 'Senior Engineer',
        rankOrder: 4,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
      { isNewRecord: false, raw: true }
    );

    instance.set('name', 'Staff Engineer');
    instance.set('rankOrder', 5);

    await triggerHook(TestOrgLevel, 'afterUpdate', instance, {
      transaction: fakeTx,
    });

    expect(createAuditSpy).toHaveBeenCalledWith(
      {
        entityId: '11111111-1111-1111-1111-111111111111',
        action: 'UPDATE',
        oldValues: {
          id: '11111111-1111-1111-1111-111111111111',
          code: 'IC4',
          name: 'Senior Engineer',
          rankOrder: 4,
          createdAt: '2026-12-06T10:00:00.000Z',
          updatedAt: '2026-12-06T10:00:00.000Z',
          deletedAt: null,
        },
        newValues: {
          id: '11111111-1111-1111-1111-111111111111',
          code: 'IC4',
          name: 'Staff Engineer',
          rankOrder: 5,
          createdAt: '2026-12-06T10:00:00.000Z',
          updatedAt: '2026-12-06T10:00:00.000Z',
          deletedAt: null,
        },
        changedBy: null,
      },
      { transaction: fakeTx }
    );
  });

  it('writes DELETE audit row with oldValues before deletion and newValues = null', async () => {
    const createAuditSpy = vi
      .spyOn(TestOrgLevelAudit, 'create')
      .mockResolvedValue({} as never);
    const fakeTx = { id: 'tx-3' } as unknown as Transaction;
    const now = new Date('2026-12-06T10:00:00.000Z');
    const deletedAt = new Date('2026-12-06T11:00:00.000Z');

    const instance = TestOrgLevel.build(
      {
        id: '11111111-1111-1111-1111-111111111111',
        code: 'IC4',
        name: 'Senior Engineer',
        rankOrder: 4,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
      { isNewRecord: false, raw: true }
    );
    instance.set('deletedAt', deletedAt);

    await triggerHook(TestOrgLevel, 'afterDestroy', instance, {
      transaction: fakeTx,
    });

    expect(createAuditSpy).toHaveBeenCalledWith(
      {
        entityId: '11111111-1111-1111-1111-111111111111',
        action: 'DELETE',
        oldValues: {
          id: '11111111-1111-1111-1111-111111111111',
          code: 'IC4',
          name: 'Senior Engineer',
          rankOrder: 4,
          createdAt: '2026-12-06T10:00:00.000Z',
          updatedAt: '2026-12-06T10:00:00.000Z',
          deletedAt: null,
        },
        newValues: null,
        changedBy: null,
      },
      { transaction: fakeTx }
    );
  });

  it('excludes configured sensitive fields such as passwordHash from snapshots', async () => {
    const createAuditSpy = vi
      .spyOn(TestHrEmployeeAudit, 'create')
      .mockResolvedValue({} as never);
    const now = new Date('2026-12-06T10:00:00.000Z');

    const instance = TestHrEmployee.build({
      id: '22222222-2222-2222-2222-222222222222',
      fullName: 'Maya Lin',
      email: 'maya@acme.com',
      passwordHash: '$2a$12$secret',
      isActive: true,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });

    await triggerHook(TestHrEmployee, 'afterCreate', instance, {});

    const payload = createAuditSpy.mock.calls[0]?.[0];
    expect(payload?.newValues).not.toHaveProperty('passwordHash');
    expect(payload?.newValues).toMatchObject({
      id: '22222222-2222-2222-2222-222222222222',
      fullName: 'Maya Lin',
      email: 'maya@acme.com',
      isActive: true,
    });
  });
});
