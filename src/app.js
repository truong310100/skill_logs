import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import session from 'express-session'
import flash from 'connect-flash'
import methodOverride from 'method-override'
import { Edge } from 'edge.js'

import { Product, AuditLog, SystemLog, WalLog } from './infrastructure/database/models/index.js'
import ProductRepository from './infrastructure/database/repositories/ProductRepository.js'
import AuditLogRepository from './infrastructure/database/repositories/AuditLogRepository.js'
import WalLogRepository from './infrastructure/database/repositories/WalLogRepository.js'
import ProductService from './application/services/ProductService.js'
import AuditLogService from './application/services/AuditLogService.js'
import SystemLogService from './application/services/SystemLogService.js'
import RecoveryService from './application/services/RecoveryService.js'
import Log4jsLogger from './infrastructure/logging/Log4jsLogger.js'
import ProductController from './presentation/controllers/ProductController.js'
import LogController from './presentation/controllers/LogController.js'
import DashboardController from './presentation/controllers/DashboardController.js'
import correlationIdMiddleware from './infrastructure/middleware/correlationId.js'
import requestLoggerMiddleware from './infrastructure/middleware/requestLogger.js'
import errorHandler from './infrastructure/middleware/errorHandler.js'
import setupRoutes from './presentation/routes/index.js'
import { formatDate, safeJsonParse, truncate } from './shared/helpers.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export async function createApp() {
  const app = express()

  // --- Edge template engine ---
  const edge = Edge.create()
  edge.mount(path.join(__dirname, 'presentation/views'))
  edge.global('formatDate', formatDate)
  edge.global('safeJsonParse', safeJsonParse)
  edge.global('truncate', truncate)
  edge.global('JSON', JSON)

  // --- Middleware ---
  app.use(express.urlencoded({ extended: true }))
  app.use(express.json())
  app.use(methodOverride('_method'))
  app.use(methodOverride((req) => {
    if (req.body && typeof req.body === 'object' && '_method' in req.body) {
      const method = req.body._method
      delete req.body._method
      return method
    }
  }))
  app.use(session({
    secret: process.env.SESSION_SECRET || 'help-log-secret-dev',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 60 * 60 * 1000 },
  }))
  app.use(flash())
  app.use(correlationIdMiddleware)

  // --- Static files ---
  app.use(express.static(path.join(__dirname, '..', 'public')))

  // --- DI Container ---
  const fileLogger = new Log4jsLogger()

  const productRepo = new ProductRepository(Product)
  const auditLogRepo = new AuditLogRepository(AuditLog)
  const walLogRepo = new WalLogRepository(WalLog)

  const auditLogService = new AuditLogService(auditLogRepo)
  const systemLogService = new SystemLogService(SystemLog)
  const recoveryService = new RecoveryService(walLogRepo, productRepo)
  const productService = new ProductService(productRepo, auditLogService, recoveryService, systemLogService, fileLogger)

  // --- Request logger (after DI) ---
  app.use(requestLoggerMiddleware(systemLogService))

  // --- Controllers ---
  const productController = new ProductController(productService, auditLogService, edge)
  const logController = new LogController(auditLogService, systemLogService, recoveryService, edge)
  const dashboardController = new DashboardController(productService, auditLogService, recoveryService, edge)

  // --- Routes ---
  setupRoutes(app, { productController, logController, dashboardController })

  // --- Error handler (must be last) ---
  app.use(errorHandler)

  return app
}
