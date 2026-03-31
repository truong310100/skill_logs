import { Router } from 'express'

/**
 * productRoutes — Route definitions cho /products
 *
 * [SOLID — Single Responsibility]
 * Chỉ map HTTP verb + URL pattern → controller method.
 * KHÔNG chứa logic xử lý — delegate hoàn toàn cho controller.
 */
export default function productRoutes(productController) {
  const router = Router()

  router.get('/', (req, res, next) => productController.index(req, res, next))
  router.get('/create', (req, res, next) => productController.createForm(req, res, next))
  router.post('/', (req, res, next) => productController.create(req, res, next))
  router.get('/:id', (req, res, next) => productController.show(req, res, next))
  router.get('/:id/edit', (req, res, next) => productController.editForm(req, res, next))
  router.put('/:id', (req, res, next) => productController.update(req, res, next))
  router.delete('/:id', (req, res, next) => productController.delete(req, res, next))

  return router
}
