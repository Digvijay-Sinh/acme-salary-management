import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
  NonAttribute,
  Sequelize,
} from 'sequelize';
import { Currency } from './Currency';
import { Employee } from './Employee';

export class EmployeeSalaryDetail extends Model<
  InferAttributes<EmployeeSalaryDetail>,
  InferCreationAttributes<EmployeeSalaryDetail>
> {
  declare id: CreationOptional<string>;
  declare employeeId: ForeignKey<Employee['id']>;
  declare currencyCode: ForeignKey<Currency['code']>;
  declare currency?: NonAttribute<Currency>;
  declare basePay: string;
  declare bonus: CreationOptional<string>;
  declare allowances: CreationOptional<string>;
  declare totalPay: CreationOptional<string | null>;
  declare isCurrent: CreationOptional<boolean>;
  declare effectiveFrom: string;
  declare effectiveTo: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

function computeTotalPay(instance: EmployeeSalaryDetail): void {
  const base = Number(instance.basePay ?? 0);
  const bonus = Number(instance.bonus ?? 0);
  const allowances = Number(instance.allowances ?? 0);
  instance.totalPay = (base + bonus + allowances).toFixed(2);
}

export function initEmployeeSalaryDetailModel(
  sequelize: Sequelize
): typeof EmployeeSalaryDetail {
  EmployeeSalaryDetail.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      employeeId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'employees',
          key: 'id',
        },
      },
      currencyCode: {
        type: DataTypes.CHAR(3),
        allowNull: false,
        references: {
          model: 'currencies',
          key: 'code',
        },
      },
      basePay: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: false,
      },
      bonus: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: false,
        defaultValue: 0,
      },
      allowances: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: false,
        defaultValue: 0,
      },
      totalPay: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: true,
      },
      isCurrent: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      effectiveFrom: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      effectiveTo: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      deletedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'EmployeeSalaryDetail',
      tableName: 'employeeSalaryDetails',
      freezeTableName: true,
      timestamps: true,
      paranoid: true,
      indexes: [
        {
          unique: true,
          fields: ['employeeId'],
          where: {
            isCurrent: true,
            deletedAt: null,
          },
        },
      ],
      hooks: {
        beforeValidate: computeTotalPay,
        beforeSave: computeTotalPay,
      },
    }
  );

  return EmployeeSalaryDetail;
}
