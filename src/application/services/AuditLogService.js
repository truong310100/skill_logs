import { getCorrelationId } from '../../shared/correlationStore.js'
import { AUDIT_ACTION } from '../../shared/constants.js'

/**
 * AuditLogService — Ghi audit trail (ai thay đổi gì, khi nào)
 *
 * [SOLID — Single Responsibility] Chỉ lo ghi/đọc audit log.
 * [SOLID — Dependency Inversion] Depend on IAuditLogRepository (abstraction).
 */
export default class AuditLogService {
  constructor(auditLogRepository) {
    this.repo = auditLogRepository
  }

  async logCreate(entityName, entityId, newValues, performedBy, { transaction } = {}) {
    await this.repo.create({
      entity_name: entityName,
      entity_id: entityId,
      action: AUDIT_ACTION.CREATE,
      old_values: null,
      new_values: JSON.stringify(newValues),
      changed_fields: JSON.stringify(Object.keys(newValues)),
      performed_by: performedBy,
      correlation_id: getCorrelationId(),
    }, { transaction })
  }

  async logUpdate(entityName, entityId, oldValues, newValues, performedBy, { transaction } = {}) {
    const changedFields = Object.keys(newValues).filter(
      key => JSON.stringify(oldValues[key]) !== JSON.stringify(newValues[key])
    )
    await this.repo.create({
      entity_name: entityName,
      entity_id: entityId,
      action: AUDIT_ACTION.UPDATE,
      old_values: JSON.stringify(oldValues),
      new_values: JSON.stringify(newValues),
      changed_fields: JSON.stringify(changedFields),
      performed_by: performedBy,
      correlation_id: getCorrelationId(),
    }, { transaction })
  }

  async logDelete(entityName, entityId, oldValues, performedBy, { transaction } = {}) {
    await this.repo.create({
      entity_name: entityName,
      entity_id: entityId,
      action: AUDIT_ACTION.DELETE,
      old_values: JSON.stringify(oldValues),
      new_values: null,
      changed_fields: null,
      performed_by: performedBy,
      correlation_id: getCorrelationId(),
    }, { transaction })
  }

  async findAll(filters) {
    return this.repo.findAll(filters)
  }

  async findByEntity(entityName, entityId) {
    return this.repo.findByEntity(entityName, entityId)
  }

  async countToday() {
    return this.repo.countToday()
  }

  async findRecent(limit) {
    return this.repo.findRecent(limit)
  }
}
