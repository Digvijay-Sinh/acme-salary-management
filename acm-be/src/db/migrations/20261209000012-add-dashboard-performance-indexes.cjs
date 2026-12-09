'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.sequelize.query(
        'CREATE INDEX IF NOT EXISTS "employees_active_dashboard_filter_idx" ON "employees" ("status", "locationId", "departmentId", "orgLevelId") WHERE "deletedAt" IS NULL;',
        { transaction }
      );
      await queryInterface.sequelize.query(
        'CREATE INDEX IF NOT EXISTS "employee_salary_details_emp_created_at_idx" ON "employeeSalaryDetails" ("employeeId", "createdAt" DESC) WHERE "deletedAt" IS NULL;',
        { transaction }
      );
      await queryInterface.sequelize.query(
        'CREATE INDEX IF NOT EXISTS "employees_audit_changed_at_desc_idx" ON "employeesAudit" ("changedAt" DESC);',
        { transaction }
      );
      await queryInterface.sequelize.query(
        'CREATE INDEX IF NOT EXISTS "employee_salary_details_audit_changed_at_desc_idx" ON "employeeSalaryDetailsAudit" ("changedAt" DESC);',
        { transaction }
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.sequelize.query(
        'DROP INDEX IF EXISTS "employee_salary_details_audit_changed_at_desc_idx";',
        { transaction }
      );
      await queryInterface.sequelize.query(
        'DROP INDEX IF EXISTS "employees_audit_changed_at_desc_idx";',
        { transaction }
      );
      await queryInterface.sequelize.query(
        'DROP INDEX IF EXISTS "employee_salary_details_emp_created_at_idx";',
        { transaction }
      );
      await queryInterface.sequelize.query(
        'DROP INDEX IF EXISTS "employees_active_dashboard_filter_idx";',
        { transaction }
      );
    });
  },
};
