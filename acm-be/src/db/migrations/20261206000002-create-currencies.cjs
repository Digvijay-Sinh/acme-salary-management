'use strict';

const { createAuditTable } = require('../migrationHelpers.cjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        'currencies',
        {
          code: {
            type: Sequelize.CHAR(3),
            allowNull: false,
            primaryKey: true,
          },
          name: {
            type: Sequelize.STRING(100),
            allowNull: false,
          },
          symbol: {
            type: Sequelize.STRING(10),
            allowNull: false,
          },
          usdExchangeRate: {
            type: Sequelize.DECIMAL(12, 6),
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

      await createAuditTable(
        queryInterface,
        Sequelize,
        {
          tableName: 'currenciesAudit',
          entityTable: 'currencies',
          entityKey: 'code',
          entityIdType: 'CHAR3',
        },
        transaction
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.dropTable('currenciesAudit', { transaction });
      await queryInterface.dropTable('currencies', { transaction });
    });
  },
};
