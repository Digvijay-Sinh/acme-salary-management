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
import { Currency } from './Currency';

export class Location extends Model<
  InferAttributes<Location>,
  InferCreationAttributes<Location>
> {
  declare id: CreationOptional<string>;
  declare country: string;
  declare payMultiplier: string;
  declare currencyCode: ForeignKey<Currency['code']>;
  declare currency?: NonAttribute<Currency>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

export function initLocationModel(sequelize: Sequelize): typeof Location {
  Location.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      country: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      payMultiplier: {
        type: DataTypes.DECIMAL(6, 4),
        allowNull: false,
      },
      currencyCode: {
        type: DataTypes.CHAR(3),
        allowNull: false,
        references: {
          model: 'currencies',
          key: 'code',
        },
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
      modelName: 'Location',
      tableName: 'locations',
      freezeTableName: true,
      timestamps: true,
      paranoid: true,
      indexes: [
        {
          unique: true,
          fields: ['country'],
          where: { deletedAt: null },
        },
      ],
    }
  );

  return Location;
}
