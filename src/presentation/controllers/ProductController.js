import { buildPagination } from '../../shared/helpers.js'

/**
 * ProductController — Thin Controller (Presentation layer)
 *
 * [SOLID — Single Responsibility]
 * Chỉ lo: nhận HTTP request → gọi service → render view / redirect.
 * KHÔNG chứa business logic (→ Service), KHÔNG truy cập DB trực tiếp (→ Repository).
 *
 * [Clean Architecture]
 * Presentation layer — phụ thuộc Application layer (services),
 * KHÔNG phụ thuộc Infrastructure layer.
 */
export default class ProductController {
  constructor(productService, auditLogService, edge) {
    this.productService = productService
    this.auditLogService = auditLogService
    this.edge = edge
  }

  async index(req, res, next) {
    try {
      const page = parseInt(req.query.page) || 1
      const search = req.query.search || ''
      const status = req.query.status || ''
      const result = await this.productService.findAll({ page, limit: 10, search, status })
      const pagination = buildPagination(page, result.totalPages, '/products', { search, status })

      const html = await this.edge.render('pages/products/index', {
        products: result.rows,
        total: result.count,
        pagination,
        search,
        status,
        flash: { success: req.flash('success'), error: req.flash('error') },
      })
      res.send(html)
    } catch (err) {
      next(err)
    }
  }

  async show(req, res, next) {
    try {
      const product = await this.productService.findById(req.params.id)
      const auditLogs = await this.auditLogService.findByEntity('Product', product.id)

      const html = await this.edge.render('pages/products/show', {
        product: product.toJSON(),
        auditLogs,
        flash: { success: req.flash('success'), error: req.flash('error') },
      })
      res.send(html)
    } catch (err) {
      next(err)
    }
  }

  async createForm(req, res, next) {
    try {
      const html = await this.edge.render('pages/products/create', {
        flash: { error: req.flash('error') },
      })
      res.send(html)
    } catch (err) {
      next(err)
    }
  }

  async create(req, res, next) {
    try {
      await this.productService.create(req.body, req.ip)
      req.flash('success', 'Tạo sản phẩm thành công!')
      res.redirect('/products')
    } catch (err) {
      if (err.statusCode === 400) {
        req.flash('error', err.message)
        return res.redirect('/products/create')
      }
      next(err)
    }
  }

  async editForm(req, res, next) {
    try {
      const product = await this.productService.findById(req.params.id)
      const html = await this.edge.render('pages/products/edit', {
        product: product.toJSON(),
        flash: { error: req.flash('error') },
      })
      res.send(html)
    } catch (err) {
      next(err)
    }
  }

  async update(req, res, next) {
    try {
      await this.productService.update(req.params.id, req.body, req.ip)
      req.flash('success', 'Cập nhật sản phẩm thành công!')
      res.redirect(`/products/${req.params.id}`)
    } catch (err) {
      if (err.statusCode === 400) {
        req.flash('error', err.message)
        return res.redirect(`/products/${req.params.id}/edit`)
      }
      next(err)
    }
  }

  async delete(req, res, next) {
    try {
      await this.productService.delete(req.params.id, req.ip)
      req.flash('success', 'Xóa sản phẩm thành công!')
      res.redirect('/products')
    } catch (err) {
      next(err)
    }
  }
}
