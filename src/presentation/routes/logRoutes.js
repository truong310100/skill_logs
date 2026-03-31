import { Router } from 'express'

export default function logRoutes(logController) {
  const router = Router()

  router.get('/audit', (req, res, next) => logController.auditLogs(req, res, next))
  router.get('/system', (req, res, next) => logController.systemLogs(req, res, next))
  router.get('/wal', (req, res, next) => logController.walLogs(req, res, next))
  router.post('/wal/:id/undo', (req, res, next) => logController.undoWal(req, res, next))
  router.post('/wal/:id/redo', (req, res, next) => logController.redoWal(req, res, next))
  router.post('/wal/restore', (req, res, next) => logController.restoreToPoint(req, res, next))

  return router
}
