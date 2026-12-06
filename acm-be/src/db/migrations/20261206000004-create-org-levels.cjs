'use strict';

const { createAuditTable } = require('../migrationHelpers.cjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        'orgLevels',
        {
          id: {
            type: Sequelize.UUID,
            allowNull: false,
            primaryKey: true,
            defaultValue: Sequelize.literal('gen_random_uuid()'),
          },
          code: {
            type: Sequelize.STRING(20),
            allowNull: false,
          },
          name: {
            type: Sequelize.STRING(100),
            allowNull: false,
          },
          rankOrder: {
            type: Sequelize.INTEGER,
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

      await queryInterface.addIndex('orgLevels', ['code'], {
        name: 'org_levels_code_active_unique_idx',
        unique: true,
        where: { deletedAt: null },
        transaction,
      });

      await createAuditTable(
        queryInterface,
        Sequelize,
        {
          tableName: 'orgLevelsAudit',
          entityTable: 'orgLevels',
        },
        transaction
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.dropTable('orgLevelsAudit', { transaction });
      await queryInterface.dropTable('orgLevels', { transaction });
    });
  },
};
