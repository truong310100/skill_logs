import { Op } from 'sequelize'
import IProductRepository from '../../../core/interfaces/IProductRepository.js'

/**
 * ProductRepository — Concrete implementation của IProductRepository
 *
 * [SOLID — Liskov Substitution]
 * Extends IProductRepository → có thể thay thế bằng bất kỳ implementation nào
 * khác (MockProductRepository cho test, MongoProductRepository cho noSQL...).
 *
 * [SOLID — Single Responsibility]
 * Chỉ lo data access (Sequelize queries). KHÔNG chứa business logic.
 */
export default class ProductRepository extends IProductRepository {
  constructor(model) {
    super()
    this.model = model
  }

  async findAll({ page = 1, limit = 10, search = '', status = '' } = {}) {
    const where = {}
    if (search) {
      where.name = { [Op.like]: `%${search}%` }
    }
    if (status) {
      where.status = status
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

  async findById(id) {
    return this.model.findByPk(id)
  }

  async create(data, { transaction } = {}) {
    return this.model.create(data, { transaction })
  }

  async update(id, data, { transaction } = {}) {
    const record = await this.model.findByPk(id)
    if (!record) return null
    return record.update(data, { transaction })
  }

  async delete(id, { transaction } = {}) {
    const record = await this.model.findByPk(id)
    if (!record) return null
    await record.destroy({ transaction })
    return record
  }

  async count(where = {}) {
    return this.model.count({ where })
  }
}
