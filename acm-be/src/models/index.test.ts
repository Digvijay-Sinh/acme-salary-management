import { Model, ModelStatic, Sequelize } from 'sequelize';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../config/database', () => ({
  sequelize: new Sequelize('postgres://localhost:5432/acm_test', {
    dialect: 'postgres',
    logging: false,
  }),
}));

import {
  Currency,
  Department,
  Employee,
  EmployeeSalaryDetail,
  HrEmployee,
  JobGroup,
  Location,
  OrgLevel,
  OrgLevelPayBand,
} from './index';

describe('models/index audit hook registration', () => {
  const coreModels: ModelStatic<Model>[] = [
    HrEmployee,
    Currency,
    Department,
    OrgLevel,
    JobGroup,
    Location,
    OrgLevelPayBand,
    Employee,
    EmployeeSalaryDetail,
  ];

  it.each(coreModels.map((model) => [model.name, model]))(
    'registers afterCreate, afterUpdate, and afterDestroy audit hooks on %s',
    (_name, model) => {
      expect(model.hasHooks('afterCreate')).toBe(true);
      expect(model.hasHooks('afterUpdate')).toBe(true);
      expect(model.hasHooks('afterDestroy')).toBe(true);
    }
  );
});
