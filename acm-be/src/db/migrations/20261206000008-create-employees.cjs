'use strict';

const { createAuditTable } = require('../migrationHelpers.cjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        'employees',
        {
          id: {
            type: Sequelize.UUID,
            allowNull: false,
            primaryKey: true,
            defaultValue: Sequelize.literal('gen_random_uuid()'),
          },
          employeeCode: {
            type: Sequelize.STRING(50),
            allowNull: false,
          },
          fullName: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },
          email: {
            type: Sequelize.STRING(255),
            allowNull: true,
          },
          departmentId: {
            type: Sequelize.UUID,
            allowNull: false,
            references: {
              model: 'departments',
              key: 'id',
            },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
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
          locationId: {
            type: Sequelize.UUID,
            allowNull: false,
            references: {
              model: 'locations',
              key: 'id',
            },
            onUpdate: 'CASCADE',
            onDelete: 'RESTRICT',
          },
          status: {
            type: Sequelize.STRING(20),
            allowNull: false,
            defaultValue: 'ACTIVE',
          },
          joinedAt: {
            type: Sequelize.DATEONLY,
            allowNull: true,
          },
          leftAt: {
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

      await queryInterface.addIndex('employees', ['employeeCode'], {
        name: 'employees_code_active_unique_idx',
        unique: true,
        where: { deletedAt: null },
        transaction,
      });

      await queryInterface.addIndex('employees', ['email'], {
        name: 'employees_email_active_unique_idx',
        unique: true,
        where: { deletedAt: null },
        transaction,
      });

      await queryInterface.addIndex(
        'employees',
        ['status', 'departmentId', 'orgLevelId', 'locationId'],
        {
          name: 'employees_status_dept_level_location_idx',
          transaction,
        }
      );

      await createAuditTable(
        queryInterface,
        Sequelize,
        {
          tableName: 'employeesAudit',
          entityTable: 'employees',
        },
        transaction
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.dropTable('employeesAudit', { transaction });
      await queryInterface.dropTable('employees', { transaction });
    });
  },
};
