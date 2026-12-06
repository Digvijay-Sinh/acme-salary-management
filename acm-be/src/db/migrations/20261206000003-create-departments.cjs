'use strict';

const { createAuditTable } = require('../migrationHelpers.cjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        'departments',
        {
          id: {
            type: Sequelize.UUID,
            allowNull: false,
            primaryKey: true,
            defaultValue: Sequelize.literal('gen_random_uuid()'),
          },
          name: {
            type: Sequelize.STRING(120),
            allowNull: false,
          },
          code: {
            type: Sequelize.STRING(30),
            allowNull: false,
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

      await queryInterface.addIndex('departments', ['name'], {
        name: 'departments_name_active_unique_idx',
        unique: true,
        where: { deletedAt: null },
        transaction,
      });

      await queryInterface.addIndex('departments', ['code'], {
        name: 'departments_code_active_unique_idx',
        unique: true,
        where: { deletedAt: null },
        transaction,
      });

      await createAuditTable(
        queryInterface,
        Sequelize,
        {
          tableName: 'departmentsAudit',
          entityTable: 'departments',
        },
        transaction
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.dropTable('departmentsAudit', { transaction });
      await queryInterface.dropTable('departments', { transaction });
    });
  },
};
