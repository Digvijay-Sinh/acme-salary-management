'use strict';

const { createAuditTable } = require('../migrationHelpers.cjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        'employeeSalaryDetails',
        {
          id: {
            type: Sequelize.UUID,
            allowNull: false,
            primaryKey: true,
            defaultValue: Sequelize.literal('gen_random_uuid()'),
          },
          employeeId: {
            type: Sequelize.UUID,
            allowNull: false,
            references: {
              model: 'employees',
              key: 'id',
            },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
          },
          currencyCode: {
            type: Sequelize.CHAR(3),
            allowNull: false,
            references: {
              model: 'currencies',
              key: 'code',
            },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
          },
          basePay: {
            type: Sequelize.DECIMAL(14, 2),
            allowNull: false,
          },
          bonus: {
            type: Sequelize.DECIMAL(14, 2),
            allowNull: false,
            defaultValue: 0,
          },
          allowances: {
            type: Sequelize.DECIMAL(14, 2),
            allowNull: false,
            defaultValue: 0,
          },
          totalPay: {
            type: Sequelize.DECIMAL(14, 2),
            allowNull: true,
          },
          isCurrent: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true,
          },
          effectiveFrom: {
            type: Sequelize.DATEONLY,
            allowNull: false,
          },
          effectiveTo: {
            type: Sequelize.DATEONLY,
            allowNull: true,
          },
          createdAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.fn('NOW'),
          },
          updatedAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.fn('NOW'),
          },
          deletedAt: {
            type: Sequelize.DATE,
            allowNull: true,
          },
        },
        { transaction }
      );

      await queryInterface.addIndex('employeeSalaryDetails', ['employeeId'], {
        name: 'employee_salary_details_current_active_unique_idx',
        unique: true,
        where: { isCurrent: true, deletedAt: null },
        transaction,
      });

      await createAuditTable(
        queryInterface,
        Sequelize,
        {
          tableName: 'employeeSalaryDetailsAudit',
          entityTable: 'employeeSalaryDetails',
        },
        transaction
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.dropTable('employeeSalaryDetailsAudit', { transaction });
      await queryInterface.dropTable('employeeSalaryDetails', { transaction });
    });
  },
};
