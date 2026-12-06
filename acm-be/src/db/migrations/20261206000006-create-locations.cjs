'use strict';

const { createAuditTable } = require('../migrationHelpers.cjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        'locations',
        {
          id: {
            type: Sequelize.UUID,
            allowNull: false,
            primaryKey: true,
            defaultValue: Sequelize.literal('gen_random_uuid()'),
          },
          country: {
            type: Sequelize.STRING(100),
            allowNull: false,
          },
          payMultiplier: {
            type: Sequelize.DECIMAL(6, 4),
            allowNull: false,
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

      await queryInterface.addIndex('locations', ['country'], {
        name: 'locations_country_active_unique_idx',
        unique: true,
        where: { deletedAt: null },
        transaction,
      });

      await createAuditTable(
        queryInterface,
        Sequelize,
        {
          tableName: 'locationsAudit',
          entityTable: 'locations',
        },
        transaction
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.dropTable('locationsAudit', { transaction });
      await queryInterface.dropTable('locations', { transaction });
    });
  },
};
