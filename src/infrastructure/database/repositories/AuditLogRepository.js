import { Op } from 'sequelize'
import IAuditLogRepository from '../../../core/interfaces/IAuditLogRepository.js'

export default class AuditLogRepository extends IAuditLogRepository {
  constructor(model) {
    super()
    this.model = model
  }

  async create(data, { transaction } = {}) {
    return this.model.create(data, { transaction })
  }

  async findAll({ page = 1, limit = 20, entity_name = '', action = '', dateFrom = '', dateTo = '' } = {}) {
    const where = {}
    if (entity_name) where.entity_name = entity_name
    if (action) where.action = action
    if (dateFrom || dateTo) {
      where.created_at = {}
      if (dateFrom) where.created_at[Op.gte] = new Date(dateFrom)
      if (dateTo) where.created_at[Op.lte] = new Date(dateTo + 'T23:59:59')
    }

    const offset = (page - 1) * limit
    const { rows, count } = await this.model.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    })

    return { rows, count, totalPages: Math.ceil(count / limit) }
  }

  async findByEntity(entityName, entityId) {
    return this.model.findAll({
      where: { entity_name: entityName, entity_id: entityId },
      order: [['created_at', 'DESC']],
    })
  }

  async countToday() {
    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)
    return this.model.count({
      where: { created_at: { [Op.gte]: startOfDay } },
    })
  }

  async findRecent(limit = 5) {
    return this.model.findAll({
      order: [['created_at', 'DESC']],
      limit,
    })
  }
}
