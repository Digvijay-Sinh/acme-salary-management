'use strict';

/**
 * Creates an immutable *Audit table and its (entityId, changedAt) index.
 */
async function createAuditTable(queryInterface, Sequelize, config, transaction) {
  const {
    tableName,
    entityTable,
    entityKey = 'id',
    entityIdType = 'UUID',
  } = config;

  await queryInterface.createTable(
    tableName,
    {
      auditId: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
      },
      entityId: {
        type: entityIdType === 'CHAR3' ? Sequelize.CHAR(3) : Sequelize.UUID,
        allowNull: false,
        references: {
          model: entityTable,
          key: entityKey,
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      action: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      oldValues: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      newValues: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      changedBy: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'hrEmployees',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      changedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    },
    { transaction }
  );

  await queryInterface.addIndex(tableName, ['entityId', 'changedAt'], {
    name: `${tableName}_entity_id_changed_at_idx`,
    transaction,
  });
}

module.exports = {
  createAuditTable,
};
