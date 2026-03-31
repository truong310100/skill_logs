import { PRODUCT_STATUS } from '../../shared/constants.js'
import { ValidationError } from '../errors/ServiceError.js'

/**
 * Product — Domain Entity
 *
 * [SOLID — Single Responsibility]
 * Chỉ chứa business rules + validation cho Product.
 * KHÔNG biết về database, HTTP, hay framework nào.
 *
 * [Clean Architecture]
 * Nằm ở Core layer — không phụ thuộc bất kỳ layer nào khác.
 * Các layer ngoài (Application, Infrastructure) phụ thuộc vào entity này.
 */
export default class Product {
  constructor({ name, description, price, quantity, status }) {
    this.name = name
    this.description = description || null
    this.price = price
    this.quantity = quantity
    this.status = status || PRODUCT_STATUS.ACTIVE
  }

  validate() {
    if (!this.name || typeof this.name !== 'string' || !this.name.trim()) {
      throw new ValidationError('Tên sản phẩm không được để trống')
    }
    if (this.name.trim().length > 255) {
      throw new ValidationError('Tên sản phẩm tối đa 255 ký tự')
    }

    const price = Number(this.price)
    if (isNaN(price) || price < 0) {
      throw new ValidationError('Giá phải là số >= 0')
    }

    const qty = Number(this.quantity)
    if (isNaN(qty) || qty < 0 || !Number.isInteger(qty)) {
      throw new ValidationError('Số lượng phải là số nguyên >= 0')
    }

    const validStatuses = Object.values(PRODUCT_STATUS)
    if (!validStatuses.includes(this.status)) {
      throw new ValidationError(`Trạng thái phải là: ${validStatuses.join(', ')}`)
    }

    return {
      name: this.name.trim(),
      description: this.description?.trim() || null,
      price,
      quantity: qty,
      status: this.status,
    }
  }
}
