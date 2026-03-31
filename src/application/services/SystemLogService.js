import { Op } from 'sequelize'
import { getCorrelationId } from '../../shared/correlationStore.js'
import { LOG_LEVEL } from '../../shared/constants.js'

/**
 * SystemLogService — Ghi system log vào DB (level, category, correlationId)
 *
 * [SOLID — Single Responsibility] Chỉ lo ghi/đọc system log.
 * [SOLID — Dependency Inversion] Nhận Sequelize model qua constructor.
 */
export default class SystemLogService {
  constructor(systemLogModel) {
    this.SystemLog = systemLogModel
  }

  async log(level, category, message, metadata = {}) {
    const correlationId = getCorrelationId()
    await this.SystemLog.create({
      level,
      category,
      message,
      metadata: typeof metadata === 'string' ? metadata : JSON.stringify(metadata),
      correlation_id: correlationId,
    })
  }

  async info(category, message, metadata) {
    return this.log(LOG_LEVEL.INFO, category, message, metadata)
  }

  async warn(category, message, metadata) {
    return this.log(LOG_LEVEL.WARN, category, message, metadata)
  }

  async error(category, message, metadata) {
    return this.log(LOG_LEVEL.ERROR, category, message, metadata)
  }

  async debug(category, message, metadata) {
    return this.log(LOG_LEVEL.DEBUG, category, message, metadata)
  }

  async findAll({ page = 1, limit = 20, level = '', category = '', dateFrom = '', dateTo = '' } = {}) {
    const where = {}
    if (level) where.level = level
    if (category) where.category = { [Op.like]: `%${category}%` }
    if (dateFrom || dateTo) {
      where.created_at = {}
      if (dateFrom) where.created_at[Op.gte] = new Date(dateFrom)
      if (dateTo) where.created_at[Op.lte] = new Date(dateTo + 'T23:59:59')
    }

    const offset = (page - 1) * limit
    const { rows, count } = await this.SystemLog.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    })

    return { rows, count, totalPages: Math.ceil(count / limit) }
  }
}
