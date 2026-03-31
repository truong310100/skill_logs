import { NotFoundException } from '../../core/errors/ServiceError.js'
import { WAL_OPERATION } from '../../shared/constants.js'
import ProductDTO from '../dto/ProductDTO.js'
import sequelize from '../../config/database.js'

/**
 * ProductService — Application Service (Use Case layer)
 *
 * [SOLID — Single Responsibility]
 * Orchestrate CRUD flow: validate → WAL → DB → audit → log.
 * KHÔNG chứa DB query (→ Repository), KHÔNG xử lý HTTP (→ Controller).
 *
 * [SOLID — Dependency Inversion]
 * Nhận dependencies qua constructor injection (repository, services, logger).
 * Depend on abstractions (interfaces), không depend concrete class.
 *
 * [SOLID — Open/Closed]
 * Thêm behavior mới bằng cách inject service mới vào constructor,
 * không sửa code CRUD hiện tại.
 */
export default class ProductService {
  constructor(productRepository, auditLogService, recoveryService, systemLogService, fileLogger) {
    this.repo = productRepository
    this.auditLogService = auditLogService
    this.recoveryService = recoveryService
    this.systemLogService = systemLogService
    this.logger = fileLogger
  }

  async findAll(options) {
    return this.repo.findAll(options)
  }

  async findById(id) {
    const product = await this.repo.findById(id)
    if (!product) throw new NotFoundException('Product', id)
    return product
  }

  async create(body, performedBy = 'system') {
    const validated = ProductDTO.fromRequest(body)
    const transaction = await sequelize.transaction()

    try {
      const walEntry = await this.recoveryService.writeAheadLog(
        WAL_OPERATION.INSERT, 'Product', null, null, validated, { transaction }
      )

      const product = await this.repo.create(validated, { transaction })

      await this.recoveryService.commitLog(walEntry.id, { transaction })

      await this.auditLogService.logCreate('Product', product.id, product.toJSON(), performedBy, { transaction })

      await transaction.commit()

      this.systemLogService.info('ProductService', `Product created: ${product.id}`, { productId: product.id }).catch(() => {})
      this.logger.info('ProductService', `Product created: ${product.id}`)

      return product
    } catch (err) {
      await transaction.rollback().catch(() => {})
      throw err
    }
  }

  async update(id, body, performedBy = 'system') {
    const validated = ProductDTO.fromRequest(body)
    const existing = await this.repo.findById(id)
    if (!existing) throw new NotFoundException('Product', id)

    const oldValues = existing.toJSON()
    const transaction = await sequelize.transaction()

    try {
      const walEntry = await this.recoveryService.writeAheadLog(
        WAL_OPERATION.UPDATE, 'Product', id, oldValues, validated, { transaction }
      )

      const updated = await this.repo.update(id, validated, { transaction })

      await this.recoveryService.commitLog(walEntry.id, { transaction })

      await this.auditLogService.logUpdate('Product', id, oldValues, updated.toJSON(), performedBy, { transaction })

      await transaction.commit()

      this.systemLogService.info('ProductService', `Product updated: ${id}`, { productId: id }).catch(() => {})
      this.logger.info('ProductService', `Product updated: ${id}`)

      return updated
    } catch (err) {
      await transaction.rollback().catch(() => {})
      throw err
    }
  }

  async delete(id, performedBy = 'system') {
    const existing = await this.repo.findById(id)
    if (!existing) throw new NotFoundException('Product', id)

    const oldValues = existing.toJSON()
    const transaction = await sequelize.transaction()

    try {
      const walEntry = await this.recoveryService.writeAheadLog(
        WAL_OPERATION.DELETE, 'Product', id, oldValues, null, { transaction }
      )

      await this.repo.delete(id, { transaction })

      await this.recoveryService.commitLog(walEntry.id, { transaction })

      await this.auditLogService.logDelete('Product', id, oldValues, performedBy, { transaction })

      await transaction.commit()

      this.systemLogService.info('ProductService', `Product deleted: ${id}`, { productId: id }).catch(() => {})
      this.logger.info('ProductService', `Product deleted: ${id}`)

      return existing
    } catch (err) {
      await transaction.rollback().catch(() => {})
      throw err
    }
  }

  async count(where) {
    return this.repo.count(where)
  }
}
