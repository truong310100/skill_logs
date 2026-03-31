import { DataTypes } from 'sequelize'

export default function defineWalLogModel(sequelize) {
  return sequelize.define('WalLog', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    transaction_id: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    entity_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    entity_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    operation: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    before_image: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    after_image: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'PENDING',
    },
    correlation_id: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
  }, {
    tableName: 'wal_logs',
    updatedAt: false,
  })
}
