export default class DashboardController {
  constructor(productService, auditLogService, recoveryService, edge) {
    this.productService = productService
    this.auditLogService = auditLogService
    this.recoveryService = recoveryService
    this.edge = edge
  }

  async index(req, res, next) {
    try {
      const [totalProducts, todayChanges, pendingWal, recentAudits] = await Promise.all([
        this.productService.count(),
        this.auditLogService.countToday(),
        this.recoveryService.countPending(),
        this.auditLogService.findRecent(5),
      ])

      const html = await this.edge.render('pages/dashboard', {
        totalProducts,
        todayChanges,
        pendingWal,
        recentAudits,
        flash: { success: req.flash('success'), error: req.flash('error') },
      })
      res.send(html)
    } catch (err) {
      next(err)
    }
  }
}
