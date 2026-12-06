'use strict';

const { createAuditTable } = require('../migrationHelpers.cjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        'orgLevelPayBands',
        {
          id: {
            type: Sequelize.UUID,
            allowNull: false,
            primaryKey: true,
            defaultValue: Sequelize.literal('gen_random_uuid()'),
          },
          orgLevelId: {
            type: Sequelize.UUID,
            allowNull: false,
            references: {
              model: 'orgLevels',
              key: 'id',
            },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
          },
          jobGroupId: {
            type: Sequelize.UUID,
            allowNull: false,
            references: {
              model: 'jobGroups',
              key: 'id',
            },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
          },
          minBasePayUsd: {
            type: Sequelize.DECIMAL(14, 2),
            allowNull: false,
          },
          midBasePayUsd: {
            type: Sequelize.DECIMAL(14, 2),
            allowNull: false,
          },
          maxBasePayUsd: {
            type: Sequelize.DECIMAL(14, 2),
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

      await queryInterface.addIndex('orgLevelPayBands', ['orgLevelId', 'jobGroupId'], {
        name: 'org_level_pay_bands_level_group_active_unique_idx',
        unique: true,
        where: { deletedAt: null },
        transaction,
      });

      await createAuditTable(
        queryInterface,
        Sequelize,
        {
          tableName: 'orgLevelPayBandsAudit',
          entityTable: 'orgLevelPayBands',
        },
        transaction
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.dropTable('orgLevelPayBandsAudit', { transaction });
      await queryInterface.dropTable('orgLevelPayBands', { transaction });
    });
  },
};
