/**
 * IProductRepository — Interface (Contract) cho Product data access
 *
 * [SOLID — Interface Segregation]
 * Tách riêng interface cho từng entity (IProductRepository, IAuditLogRepository...)
 * thay vì 1 interface khổng lồ "IRepository" cho tất cả.
 *
 * [SOLID — Dependency Inversion]
 * Service layer depend on interface này (abstraction),
 * KHÔNG depend on ProductRepository concrete class.
 * → Có thể swap implementation (mock cho test, change DB engine...).
 */
export default class IProductRepository {
  async findAll(_options) { throw new Error('Not implemented') }
  async findById(_id) { throw new Error('Not implemented') }
  async create(_data) { throw new Error('Not implemented') }
  async update(_id, _data) { throw new Error('Not implemented') }
  async delete(_id) { throw new Error('Not implemented') }
  async count(_where) { throw new Error('Not implemented') }
}
