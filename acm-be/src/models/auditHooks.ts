import { Model, ModelStatic, Transaction } from 'sequelize';
import { getUserId } from '../utils/requestContext';
import { AuditAction, BaseAuditModel } from './auditModelFactory';

declare module 'sequelize' {
  interface CreateOptions {
    auditAction?: AuditAction;
  }
  interface BulkCreateOptions {
    auditAction?: AuditAction;
  }
  interface SaveOptions {
    auditAction?: AuditAction;
  }
  interface InstanceUpdateOptions {
    auditAction?: AuditAction;
  }
  interface InstanceDestroyOptions {
    auditAction?: AuditAction;
  }
}

export interface RegisterAuditHooksOptions {
  excludeFields?: readonly string[];
}

interface HookExecutionOptions {
  transaction?: Transaction | null;
  auditAction?: AuditAction;
}

function serializeValue(value: unknown): unknown {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value;
}

function serializeSnapshot(
  raw: Record<string, unknown>,
  excludeFields: ReadonlySet<string>
): Record<string, unknown> {
  const snapshot: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (excludeFields.has(key)) {
      continue;
    }
    snapshot[key] = serializeValue(value);
  }
  return snapshot;
}

function extractCurrentSnapshot<TModel extends Model>(
  instance: TModel,
  excludeFields: ReadonlySet<string>
): Record<string, unknown> {
  const plain = instance.get({ plain: true }) as Record<string, unknown>;
  return serializeSnapshot(plain, excludeFields);
}

function extractPreviousSnapshot<TModel extends Model>(
  model: ModelStatic<TModel>,
  instance: TModel,
  excludeFields: ReadonlySet<string>
): Record<string, unknown> {
  const previousRaw: Record<string, unknown> = {};
  for (const key of Object.keys(model.getAttributes())) {
    if (excludeFields.has(key)) {
      continue;
    }
    const prevValue = instance.previous(key as keyof TModel['_attributes']);
    previousRaw[key] =
      prevValue !== undefined ? prevValue : instance.getDataValue(key as keyof TModel['_attributes']);
  }
  return serializeSnapshot(previousRaw, excludeFields);
}

function resolveEntityId<TModel extends Model>(
  model: ModelStatic<TModel>,
  instance: TModel
): string {
  const pkAttribute = model.primaryKeyAttribute as keyof TModel['_attributes'];
  return String(instance.getDataValue(pkAttribute));
}

/**
 * Attaches transactional afterCreate, afterUpdate, and afterDestroy audit hooks
 * to a Sequelize core/master model, writing immutable snapshots to its *Audit table.
 */
export function registerAuditHooks<TModel extends Model>(
  model: ModelStatic<TModel>,
  auditModel: ModelStatic<BaseAuditModel>,
  options: RegisterAuditHooksOptions = {}
): void {
  const excludeFields = new Set(options.excludeFields ?? []);

  model.addHook('afterCreate', async (instance: TModel, hookOptions: HookExecutionOptions) => {
    await auditModel.create(
      {
        entityId: resolveEntityId(model, instance),
        action: hookOptions.auditAction ?? 'CREATE',
        oldValues: null,
        newValues: extractCurrentSnapshot(instance, excludeFields),
        changedBy: getUserId() ?? null,
      },
      { transaction: hookOptions.transaction ?? undefined }
    );
  });

  model.addHook('afterUpdate', async (instance: TModel, hookOptions: HookExecutionOptions) => {
    await auditModel.create(
      {
        entityId: resolveEntityId(model, instance),
        action: hookOptions.auditAction ?? 'UPDATE',
        oldValues: extractPreviousSnapshot(model, instance, excludeFields),
        newValues: extractCurrentSnapshot(instance, excludeFields),
        changedBy: getUserId() ?? null,
      },
      { transaction: hookOptions.transaction ?? undefined }
    );
  });

  model.addHook('afterDestroy', async (instance: TModel, hookOptions: HookExecutionOptions) => {
    const oldValues = extractPreviousSnapshot(model, instance, excludeFields);
    if (model.options.paranoid && 'deletedAt' in oldValues) {
      oldValues.deletedAt = null;
    }

    await auditModel.create(
      {
        entityId: resolveEntityId(model, instance),
        action: hookOptions.auditAction ?? 'DELETE',
        oldValues,
        newValues: null,
        changedBy: getUserId() ?? null,
      },
      { transaction: hookOptions.transaction ?? undefined }
    );
  });
}
