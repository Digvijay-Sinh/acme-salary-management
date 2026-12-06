'use strict';

const { createAuditTable } = require('../migrationHelpers.cjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        'hrEmployees',
        {
          id: {
            type: Sequelize.UUID,
            allowNull: false,
            primaryKey: true,
            defaultValue: Sequelize.literal('gen_random_uuid()'),
          },
          fullName: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },
          email: {
            type: Sequelize.STRING(255),
            allowNull: false,
          },
          passwordHash: {
            type: Sequelize.STRING(255),
            allowNull: false,
          },
          isActive: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true,
          },
          lastLoginAt: {
            type: Sequelize.DATE,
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

      await queryInterface.addIndex('hrEmployees', ['email'], {
        name: 'hr_employees_email_active_unique_idx',
        unique: true,
        where: { deletedAt: null },
        transaction,
      });

      await createAuditTable(
        queryInterface,
        Sequelize,
        {
          tableName: 'hrEmployeesAudit',
          entityTable: 'hrEmployees',
        },
        transaction
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.dropTable('hrEmployeesAudit', { transaction });
      await queryInterface.dropTable('hrEmployees', { transaction });
    });
  },
};
