import { DataTypes } from 'sequelize'

export default function defineSystemLogModel(sequelize) {
  return sequelize.define('SystemLog', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    level: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    category: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    metadata: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    correlation_id: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
  }, {
    tableName: 'system_logs',
    updatedAt: false,
  })
}
