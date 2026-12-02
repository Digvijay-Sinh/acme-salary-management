import { sequelize } from '../config/database';
import { Test } from './test.model';

Test.initModel(sequelize);

export const models = {
  Test,
};

export { sequelize, Test };
export type { TestAttributes, TestCreationAttributes } from './test.model';
