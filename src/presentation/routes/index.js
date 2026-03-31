import productRoutes from './productRoutes.js'
import logRoutes from './logRoutes.js'

export default function setupRoutes(app, controllers) {
  const { productController, logController, dashboardController } = controllers

  app.get('/', (req, res, next) => dashboardController.index(req, res, next))
  app.use('/products', productRoutes(productController))
  app.use('/logs', logRoutes(logController))

  // Route giả lập lỗi — dùng để demo error UI + correlationId
  app.get('/debug/simulate-error', (_req, _res, next) => {
    const err = new Error('Đây là lỗi giả lập để kiểm tra error handling & correlation ID')
    err.statusCode = 500
    next(err)
  })
}
