import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize';

export class Currency extends Model<
  InferAttributes<Currency>,
  InferCreationAttributes<Currency>
> {
  declare code: string;
  declare name: string;
  declare symbol: string;
  declare usdExchangeRate: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare deletedAt: CreationOptional<Date | null>;
}

export function initCurrencyModel(sequelize: Sequelize): typeof Currency {
  Currency.init(
    {
      code: {
        type: DataTypes.CHAR(3),
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      symbol: {
        type: DataTypes.STRING(10),
        allowNull: false,
      },
      usdExchangeRate: {
        type: DataTypes.DECIMAL(12, 6),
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
      modelName: 'Currency',
      tableName: 'currencies',
      freezeTableName: true,
      timestamps: true,
      paranoid: true,
    }
  );

  return Currency;
}
