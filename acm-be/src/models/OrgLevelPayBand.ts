import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
  NonAttribute,
  Sequelize,
} from 'sequelize';
import { JobGroup } from './JobGroup';
import { OrgLevel } from './OrgLevel';

export class OrgLevelPayBand extends Model<
  InferAttributes<OrgLevelPayBand>,
  InferCreationAttributes<OrgLevelPayBand>
> {
  declare id: CreationOptional<string>;
  declare orgLevelId: ForeignKey<OrgLevel['id']>;
  declare jobGroupId: ForeignKey<JobGroup['id']>;
  declare minBasePayUsd: string;
  declare midBasePayUsd: string;
  declare maxBasePayUsd: string;
  declare orgLevel?: NonAttribute<OrgLevel>;
  declare jobGroup?: NonAttribute<JobGroup>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

export function initOrgLevelPayBandModel(
  sequelize: Sequelize
): typeof OrgLevelPayBand {
  OrgLevelPayBand.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      orgLevelId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'orgLevels',
          key: 'id',
        },
      },
      jobGroupId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'jobGroups',
          key: 'id',
        },
      },
      minBasePayUsd: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: false,
      },
      midBasePayUsd: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: false,
      },
      maxBasePayUsd: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: false,
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      deletedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'OrgLevelPayBand',
      tableName: 'orgLevelPayBands',
      freezeTableName: true,
      timestamps: true,
      paranoid: true,
      indexes: [
        {
          unique: true,
          fields: ['orgLevelId', 'jobGroupId'],
          where: { deletedAt: null },
        },
      ],
    }
  );

  return OrgLevelPayBand;
}
