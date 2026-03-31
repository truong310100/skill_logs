import { Op } from 'sequelize'
import IWalLogRepository from '../../../core/interfaces/IWalLogRepository.js'

export default class WalLogRepository extends IWalLogRepository {
  constructor(model) {
    super()
    this.model = model
  }

  async create(data, { transaction } = {}) {
    return this.model.create(data, { transaction })
  }

  async findById(id) {
    return this.model.findByPk(id)
  }

  async findAll({ page = 1, limit = 20, status = '', operation = '' } = {}) {
    const where = {}
    if (status) where.status = status
    if (operation) where.operation = operation

    const offset = (page - 1) * limit
    const { rows, count } = await this.model.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    })

    return { rows, count, totalPages: Math.ceil(count / limit) }
  }

  async updateStatus(id, status, { transaction } = {}) {
    const record = await this.model.findByPk(id, { transaction })
    if (!record) return null
    return record.update({ status }, { transaction })
  }

  async findPending() {
    return this.model.findAll({
      where: { status: 'PENDING' },
      order: [['id', 'ASC']],
    })
  }

  async countPending() {
    return this.model.count({ where: { status: 'PENDING' } })
  }

  async findUpToTimestamp(timestamp) {
    return this.model.findAll({
      where: {
        created_at: { [Op.lte]: new Date(timestamp) },
        status: 'COMMITTED',
      },
      order: [['id', 'ASC']],
    })
  }
}
