import { v4 as uuidv4 } from 'uuid'
import { getCorrelationId } from '../../shared/correlationStore.js'
import { WAL_STATUS, WAL_OPERATION } from '../../shared/constants.js'
import { NotFoundException } from '../../core/errors/ServiceError.js'
import sequelize from '../../config/database.js'

/**
 * RecoveryService — WAL/ARIES Recovery Engine
 *
 * Implement 3 phases của ARIES:
 * - Analysis: analyzeRecovery() — tìm PENDING entries
 * - Redo: redoOperation() / pointInTimeRestore() — replay committed changes
 * - Undo: undoOperation() — rollback về before_image
 *
 * [SOLID — Single Responsibility] Chỉ lo WAL + recovery logic.
 * [SOLID — Dependency Inversion] Nhận walLogRepo + productRepo qua constructor.
 */
export default class RecoveryService {
  constructor(walLogRepository, productRepository) {
    this.walRepo = walLogRepository
    this.productRepo = productRepository
  }

  async writeAheadLog(operation, entityName, entityId, beforeImage, afterImage, { transaction } = {}) {
    return this.walRepo.create({
      transaction_id: uuidv4(),
      entity_name: entityName,
      entity_id: entityId,
      operation,
      before_image: beforeImage ? JSON.stringify(beforeImage) : null,
      after_image: afterImage ? JSON.stringify(afterImage) : null,
      status: WAL_STATUS.PENDING,
      correlation_id: getCorrelationId(),
    }, { transaction })
  }

  async commitLog(walId, { transaction } = {}) {
    return this.walRepo.updateStatus(walId, WAL_STATUS.COMMITTED, { transaction })
  }

  async undoOperation(walId) {
    const walEntry = await this.walRepo.findById(walId)
    if (!walEntry) throw new NotFoundException('WAL Log', walId)

    const beforeImage = walEntry.before_image ? JSON.parse(walEntry.before_image) : null

    if (walEntry.operation === WAL_OPERATION.INSERT) {
      await this.productRepo.delete(walEntry.entity_id)
    } else if (walEntry.operation === WAL_OPERATION.UPDATE && beforeImage) {
      await this.productRepo.update(walEntry.entity_id, beforeImage)
    } else if (walEntry.operation === WAL_OPERATION.DELETE && beforeImage) {
      await this.productRepo.create(beforeImage)
    }

    await this.walRepo.updateStatus(walId, WAL_STATUS.UNDONE)
    return walEntry
  }

  async redoOperation(walId) {
    const walEntry = await this.walRepo.findById(walId)
    if (!walEntry) throw new NotFoundException('WAL Log', walId)

    const afterImage = walEntry.after_image ? JSON.parse(walEntry.after_image) : null

    if (walEntry.operation === WAL_OPERATION.INSERT && afterImage) {
      await this.productRepo.create(afterImage)
    } else if (walEntry.operation === WAL_OPERATION.UPDATE && afterImage) {
      await this.productRepo.update(walEntry.entity_id, afterImage)
    } else if (walEntry.operation === WAL_OPERATION.DELETE) {
      await this.productRepo.delete(walEntry.entity_id)
    }

    await this.walRepo.updateStatus(walId, WAL_STATUS.COMMITTED)
    return walEntry
  }

  async analyzeRecovery() {
    return this.walRepo.findPending()
  }

  async countPending() {
    return this.walRepo.countPending()
  }

  async findAll(filters) {
    return this.walRepo.findAll(filters)
  }

  async pointInTimeRestore(timestamp) {
    const entries = await this.walRepo.findUpToTimestamp(timestamp)
    if (!entries.length) return { restored: 0, entries: [] }

    const transaction = await sequelize.transaction()
    try {
      for (const entry of entries) {
        const afterImage = entry.after_image ? JSON.parse(entry.after_image) : null
        const beforeImage = entry.before_image ? JSON.parse(entry.before_image) : null

        if (entry.operation === WAL_OPERATION.INSERT && afterImage) {
          const existing = await this.productRepo.findById(entry.entity_id)
          if (!existing) {
            await this.productRepo.create(afterImage, { transaction })
          }
        } else if (entry.operation === WAL_OPERATION.UPDATE && afterImage) {
          await this.productRepo.update(entry.entity_id, afterImage, { transaction })
        } else if (entry.operation === WAL_OPERATION.DELETE && beforeImage) {
          await this.productRepo.delete(entry.entity_id, { transaction })
        }
      }

      await transaction.commit()
      return { restored: entries.length, entries }
    } catch (err) {
      await transaction.rollback()
      throw err
    }
  }
}
