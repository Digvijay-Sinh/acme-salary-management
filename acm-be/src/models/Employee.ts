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
import { Department } from './Department';
import type { EmployeeSalaryDetail } from './EmployeeSalaryDetail';
import { JobGroup } from './JobGroup';
import { Location } from './Location';
import { OrgLevel } from './OrgLevel';

export class Employee extends Model<
  InferAttributes<Employee>,
  InferCreationAttributes<Employee>
> {
  declare id: CreationOptional<string>;
  declare employeeCode: string;
  declare fullName: string;
  declare email: CreationOptional<string | null>;
  declare jobTitle: CreationOptional<string | null>;
  declare departmentId: ForeignKey<Department['id']>;
  declare orgLevelId: ForeignKey<OrgLevel['id']>;
  declare jobGroupId: ForeignKey<JobGroup['id']>;
  declare locationId: ForeignKey<Location['id']>;
  declare status: CreationOptional<'ACTIVE' | 'LEFT'>;
  declare joinedAt: CreationOptional<string | null>;
  declare leftAt: CreationOptional<string | null>;
  declare department?: NonAttribute<Department>;
  declare orgLevel?: NonAttribute<OrgLevel>;
  declare jobGroup?: NonAttribute<JobGroup>;
  declare location?: NonAttribute<Location>;
  declare salaryDetails?: NonAttribute<EmployeeSalaryDetail[]>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

export function initEmployeeModel(sequelize: Sequelize): typeof Employee {
  Employee.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      employeeCode: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      fullName: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      jobTitle: {
        type: DataTypes.STRING(150),
        allowNull: true,
      },
      departmentId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'departments',
          key: 'id',
        },
      },
      orgLevelId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'orgLevels',
          key: 'id',
        },
      },
      jobGroupId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'jobGroups',
          key: 'id',
        },
      },
      locationId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'locations',
          key: 'id',
        },
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'ACTIVE',
      },
      joinedAt: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      leftAt: {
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
      modelName: 'Employee',
      tableName: 'employees',
      freezeTableName: true,
      timestamps: true,
      paranoid: true,
      indexes: [
        {
          unique: true,
          fields: ['employeeCode'],
          where: { deletedAt: null },
        },
        {
          unique: true,
          fields: ['email'],
          where: { deletedAt: null },
        },
        {
          fields: ['status', 'departmentId', 'orgLevelId', 'locationId'],
        },
      ],
    }
  );

  return Employee;
}
