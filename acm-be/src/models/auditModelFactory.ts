import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  ModelStatic,
  Sequelize,
} from 'sequelize';

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'IMPORT';

export interface AuditModelAttributes<TEntityId extends string = string> {
  auditId: CreationOptional<string>;
  entityId: TEntityId;
  action: AuditAction;
  oldValues: CreationOptional<Record<string, unknown> | null>;
  newValues: CreationOptional<Record<string, unknown> | null>;
  changedBy: CreationOptional<string | null>;
  changedAt: CreationOptional<Date>;
}

export class BaseAuditModel extends Model<
  InferAttributes<BaseAuditModel>,
  InferCreationAttributes<BaseAuditModel>
> {
  declare auditId: CreationOptional<string>;
  declare entityId: string;
  declare action: AuditAction;
  declare oldValues: CreationOptional<Record<string, unknown> | null>;
  declare newValues: CreationOptional<Record<string, unknown> | null>;
  declare changedBy: CreationOptional<string | null>;
  declare changedAt: CreationOptional<Date>;
}

interface AuditModelConfig {
  modelName: string;
  tableName: string;
  entityTable: string;
  entityKey?: string;
  entityIdType?: 'UUID' | 'CHAR3';
}

export function createAuditModel(
  sequelize: Sequelize,
  config: AuditModelConfig
): ModelStatic<BaseAuditModel> {
  return sequelize.define<BaseAuditModel>(
    config.modelName,
    {
      auditId: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      entityId: {
        type: config.entityIdType === 'CHAR3' ? DataTypes.CHAR(3) : DataTypes.UUID,
        allowNull: false,
        references: {
          model: config.entityTable,
          key: config.entityKey ?? 'id',
        },
      },
      action: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
      oldValues: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      newValues: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      changedBy: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: 'hrEmployees',
          key: 'id',
        },
      },
      changedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: config.tableName,
      freezeTableName: true,
      timestamps: false,
      paranoid: false,
    }
  );
}
