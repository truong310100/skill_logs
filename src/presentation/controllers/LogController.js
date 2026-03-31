import { buildPagination } from '../../shared/helpers.js'
import { LOG_LEVEL, AUDIT_ACTION, WAL_STATUS, WAL_OPERATION } from '../../shared/constants.js'

export default class LogController {
  constructor(auditLogService, systemLogService, recoveryService, edge) {
    this.auditLogService = auditLogService
    this.systemLogService = systemLogService
    this.recoveryService = recoveryService
    this.edge = edge
  }

  async auditLogs(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1
      const { entity_name, action, dateFrom, dateTo } = req.query
      const result = await this.auditLogService.findAll({
        page, limit: 20, entity_name, action, dateFrom, dateTo,
      })
      const pagination = buildPagination(page, result.totalPages, '/logs/audit', { entity_name, action, dateFrom, dateTo })

      const html = await this.edge.render('pages/logs/audit', {
        logs: result.rows,
        total: result.count,
        pagination,
        filters: { entity_name, action, dateFrom, dateTo },
        actions: Object.values(AUDIT_ACTION),
        flash: { success: req.flash('success'), error: req.flash('error') },
      })
      res.send(html)
    } catch (err) {
      next(err)
    }
  }

  async systemLogs(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1
      const { level, category, dateFrom, dateTo } = req.query
      const result = await this.systemLogService.findAll({
        page, limit: 20, level, category, dateFrom, dateTo,
      })
      const pagination = buildPagination(page, result.totalPages, '/logs/system', { level, category, dateFrom, dateTo })

      const html = await this.edge.render('pages/logs/system', {
        logs: result.rows,
        total: result.count,
        pagination,
        filters: { level, category, dateFrom, dateTo },
        levels: Object.values(LOG_LEVEL),
        flash: { success: req.flash('success'), error: req.flash('error') },
      })
      res.send(html)
    } catch (err) {
      next(err)
    }
  }

  async walLogs(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1
      const { status, operation } = req.query
      const result = await this.recoveryService.findAll({ page, limit: 20, status, operation })
      const pendingEntries = await this.recoveryService.analyzeRecovery()
      const pagination = buildPagination(page, result.totalPages, '/logs/wal', { status, operation })

      const html = await this.edge.render('pages/logs/wal', {
        logs: result.rows,
        total: result.count,
        pagination,
        pendingEntries,
        filters: { status, operation },
        statuses: Object.values(WAL_STATUS),
        operations: Object.values(WAL_OPERATION),
        flash: { success: req.flash('success'), error: req.flash('error') },
      })
      res.send(html)
    } catch (err) {
      next(err)
    }
  }

  async undoWal(req, res, next) {
    try {
      await this.recoveryService.undoOperation(req.params.id)
      req.flash('success', 'Undo thành công!')
      res.redirect('/logs/wal')
    } catch (err) {
      req.flash('error', err.message)
      res.redirect('/logs/wal')
    }
  }

  async redoWal(req, res, next) {
    try {
      await this.recoveryService.redoOperation(req.params.id)
      req.flash('success', 'Redo thành công!')
      res.redirect('/logs/wal')
    } catch (err) {
      req.flash('error', err.message)
      res.redirect('/logs/wal')
    }
  }

  async restoreToPoint(req, res, next) {
    try {
      const { timestamp } = req.body
      if (!timestamp) {
        req.flash('error', 'Vui lòng chọn thời điểm restore')
        return res.redirect('/logs/wal')
      }
      const result = await this.recoveryService.pointInTimeRestore(timestamp)
      req.flash('success', `Point-in-time restore thành công! Đã replay ${result.restored} entries.`)
      res.redirect('/logs/wal')
    } catch (err) {
      req.flash('error', err.message)
      res.redirect('/logs/wal')
    }
  }
}
