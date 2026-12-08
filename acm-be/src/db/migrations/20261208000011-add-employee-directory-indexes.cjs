'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.sequelize.query(
        'CREATE EXTENSION IF NOT EXISTS pg_trgm;',
        { transaction }
      );

      await queryInterface.sequelize.query(
        'CREATE INDEX IF NOT EXISTS "employees_full_name_trgm_idx" ON "employees" USING gin ("fullName" gin_trgm_ops);',
        { transaction }
      );
      await queryInterface.sequelize.query(
        'CREATE INDEX IF NOT EXISTS "employees_code_trgm_idx" ON "employees" USING gin ("employeeCode" gin_trgm_ops);',
        { transaction }
      );
      await queryInterface.sequelize.query(
        'CREATE INDEX IF NOT EXISTS "employees_job_title_trgm_idx" ON "employees" USING gin ("jobTitle" gin_trgm_ops);',
        { transaction }
      );

      await queryInterface.addIndex('employees', ['departmentId'], {
        name: 'employees_department_id_idx',
        transaction,
      });
      await queryInterface.addIndex('employees', ['orgLevelId'], {
        name: 'employees_org_level_id_idx',
        transaction,
      });
      await queryInterface.addIndex('employees', ['locationId'], {
        name: 'employees_location_id_idx',
        transaction,
      });
      await queryInterface.addIndex('employees', ['jobGroupId'], {
        name: 'employees_job_group_id_idx',
        transaction,
      });
      await queryInterface.addIndex('employees', ['createdAt'], {
        name: 'employees_created_at_idx',
        transaction,
      });
      await queryInterface.addIndex('employees', ['joinedAt'], {
        name: 'employees_joined_at_idx',
        transaction,
      });

      await queryInterface.addIndex(
        'employeeSalaryDetails',
        ['isCurrent', 'employeeId'],
        {
          name: 'employee_salary_details_is_current_employee_id_idx',
          where: { deletedAt: null },
          transaction,
        }
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.removeIndex(
        'employeeSalaryDetails',
        'employee_salary_details_is_current_employee_id_idx',
        { transaction }
      );
      await queryInterface.removeIndex('employees', 'employees_joined_at_idx', { transaction });
      await queryInterface.removeIndex('employees', 'employees_created_at_idx', { transaction });
      await queryInterface.removeIndex('employees', 'employees_job_group_id_idx', { transaction });
      await queryInterface.removeIndex('employees', 'employees_location_id_idx', { transaction });
      await queryInterface.removeIndex('employees', 'employees_org_level_id_idx', { transaction });
      await queryInterface.removeIndex('employees', 'employees_department_id_idx', { transaction });
      await queryInterface.sequelize.query(
        'DROP INDEX IF EXISTS "employees_job_title_trgm_idx";',
        { transaction }
      );
      await queryInterface.sequelize.query(
        'DROP INDEX IF EXISTS "employees_code_trgm_idx";',
        { transaction }
      );
      await queryInterface.sequelize.query(
        'DROP INDEX IF EXISTS "employees_full_name_trgm_idx";',
        { transaction }
      );
    });
  },
};
