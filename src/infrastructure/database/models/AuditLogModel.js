import { DataTypes } from 'sequelize'

export default function defineAuditLogModel(sequelize) {
  return sequelize.define('AuditLog', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    entity_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    entity_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    action: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    old_values: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    new_values: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    changed_fields: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    performed_by: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    correlation_id: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
  }, {
    tableName: 'audit_logs',
    updatedAt: false,
  })
}
