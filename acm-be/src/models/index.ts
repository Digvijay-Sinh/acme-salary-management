import { Model, ModelStatic } from 'sequelize';
import { sequelize } from '../config/database';
import { registerAuditHooks } from './auditHooks';
import { BaseAuditModel, createAuditModel } from './auditModelFactory';
import { Currency, initCurrencyModel } from './Currency';
import { Department, initDepartmentModel } from './Department';
import { Employee, initEmployeeModel } from './Employee';
import {
  EmployeeSalaryDetail,
  initEmployeeSalaryDetailModel,
} from './EmployeeSalaryDetail';
import { HrEmployee, initHrEmployeeModel } from './HrEmployee';
import { initJobGroupModel, JobGroup } from './JobGroup';
import { initLocationModel, Location } from './Location';
import { initOrgLevelModel, OrgLevel } from './OrgLevel';
import {
  initOrgLevelPayBandModel,
  OrgLevelPayBand,
} from './OrgLevelPayBand';

// Initialize core & master models
initHrEmployeeModel(sequelize);
initCurrencyModel(sequelize);
initDepartmentModel(sequelize);
initOrgLevelModel(sequelize);
initJobGroupModel(sequelize);
initLocationModel(sequelize);
initOrgLevelPayBandModel(sequelize);
initEmployeeModel(sequelize);
initEmployeeSalaryDetailModel(sequelize);

// Initialize per-entity immutable audit models
const HrEmployeeAudit = createAuditModel(sequelize, {
  modelName: 'HrEmployeeAudit',
  tableName: 'hrEmployeesAudit',
  entityTable: 'hrEmployees',
});

const CurrencyAudit = createAuditModel(sequelize, {
  modelName: 'CurrencyAudit',
  tableName: 'currenciesAudit',
  entityTable: 'currencies',
  entityKey: 'code',
  entityIdType: 'CHAR3',
});

const DepartmentAudit = createAuditModel(sequelize, {
  modelName: 'DepartmentAudit',
  tableName: 'departmentsAudit',
  entityTable: 'departments',
});

const OrgLevelAudit = createAuditModel(sequelize, {
  modelName: 'OrgLevelAudit',
  tableName: 'orgLevelsAudit',
  entityTable: 'orgLevels',
});

const JobGroupAudit = createAuditModel(sequelize, {
  modelName: 'JobGroupAudit',
  tableName: 'jobGroupsAudit',
  entityTable: 'jobGroups',
});

const LocationAudit = createAuditModel(sequelize, {
  modelName: 'LocationAudit',
  tableName: 'locationsAudit',
  entityTable: 'locations',
});

const OrgLevelPayBandAudit = createAuditModel(sequelize, {
  modelName: 'OrgLevelPayBandAudit',
  tableName: 'orgLevelPayBandsAudit',
  entityTable: 'orgLevelPayBands',
});

const EmployeeAudit = createAuditModel(sequelize, {
  modelName: 'EmployeeAudit',
  tableName: 'employeesAudit',
  entityTable: 'employees',
});

const EmployeeSalaryDetailAudit = createAuditModel(sequelize, {
  modelName: 'EmployeeSalaryDetailAudit',
  tableName: 'employeeSalaryDetailsAudit',
  entityTable: 'employeeSalaryDetails',
});

// Core associations
Location.belongsTo(Currency, { foreignKey: 'currencyCode', targetKey: 'code', as: 'currency' });
Currency.hasMany(Location, { foreignKey: 'currencyCode', sourceKey: 'code', as: 'locations' });

OrgLevelPayBand.belongsTo(OrgLevel, { foreignKey: 'orgLevelId', as: 'orgLevel' });
OrgLevel.hasMany(OrgLevelPayBand, { foreignKey: 'orgLevelId', as: 'payBands' });

OrgLevelPayBand.belongsTo(JobGroup, { foreignKey: 'jobGroupId', as: 'jobGroup' });
JobGroup.hasMany(OrgLevelPayBand, { foreignKey: 'jobGroupId', as: 'payBands' });

Employee.belongsTo(Department, { foreignKey: 'departmentId', as: 'department' });
Department.hasMany(Employee, { foreignKey: 'departmentId', as: 'employees' });

Employee.belongsTo(OrgLevel, { foreignKey: 'orgLevelId', as: 'orgLevel' });
OrgLevel.hasMany(Employee, { foreignKey: 'orgLevelId', as: 'employees' });

Employee.belongsTo(JobGroup, { foreignKey: 'jobGroupId', as: 'jobGroup' });
JobGroup.hasMany(Employee, { foreignKey: 'jobGroupId', as: 'employees' });

Employee.belongsTo(Location, { foreignKey: 'locationId', as: 'location' });
Location.hasMany(Employee, { foreignKey: 'locationId', as: 'employees' });

EmployeeSalaryDetail.belongsTo(Employee, { foreignKey: 'employeeId', as: 'employee' });
Employee.hasMany(EmployeeSalaryDetail, { foreignKey: 'employeeId', as: 'salaryDetails' });

EmployeeSalaryDetail.belongsTo(Currency, { foreignKey: 'currencyCode', targetKey: 'code', as: 'currency' });
Currency.hasMany(EmployeeSalaryDetail, { foreignKey: 'currencyCode', sourceKey: 'code', as: 'salaryDetails' });

// Audit -> Entity & Actor associations
const auditMappings: Array<{
  audit: ModelStatic<BaseAuditModel>;
  entity: ModelStatic<Model>;
  key: string;
  excludeFields?: readonly string[];
}> = [
  { audit: HrEmployeeAudit, entity: HrEmployee, key: 'id', excludeFields: ['passwordHash'] },
  { audit: CurrencyAudit, entity: Currency, key: 'code' },
  { audit: DepartmentAudit, entity: Department, key: 'id' },
  { audit: OrgLevelAudit, entity: OrgLevel, key: 'id' },
  { audit: JobGroupAudit, entity: JobGroup, key: 'id' },
  { audit: LocationAudit, entity: Location, key: 'id' },
  { audit: OrgLevelPayBandAudit, entity: OrgLevelPayBand, key: 'id' },
  { audit: EmployeeAudit, entity: Employee, key: 'id' },
  { audit: EmployeeSalaryDetailAudit, entity: EmployeeSalaryDetail, key: 'id' },
];

for (const { audit, entity, key, excludeFields } of auditMappings) {
  audit.belongsTo(entity, { foreignKey: 'entityId', targetKey: key, as: 'entity' });
  entity.hasMany(audit, { foreignKey: 'entityId', sourceKey: key, as: 'audits' });
  audit.belongsTo(HrEmployee, { foreignKey: 'changedBy', as: 'changedByUser' });
  registerAuditHooks(entity, audit, { excludeFields });
}

export const models = {
  HrEmployee,
  Currency,
  Department,
  OrgLevel,
  JobGroup,
  Location,
  OrgLevelPayBand,
  Employee,
  EmployeeSalaryDetail,
  HrEmployeeAudit,
  CurrencyAudit,
  DepartmentAudit,
  OrgLevelAudit,
  JobGroupAudit,
  LocationAudit,
  OrgLevelPayBandAudit,
  EmployeeAudit,
  EmployeeSalaryDetailAudit,
};

export {
  sequelize,
  HrEmployee,
  Currency,
  Department,
  OrgLevel,
  JobGroup,
  Location,
  OrgLevelPayBand,
  Employee,
  EmployeeSalaryDetail,
  HrEmployeeAudit,
  CurrencyAudit,
  DepartmentAudit,
  OrgLevelAudit,
  JobGroupAudit,
  LocationAudit,
  OrgLevelPayBandAudit,
  EmployeeAudit,
  EmployeeSalaryDetailAudit,
};
