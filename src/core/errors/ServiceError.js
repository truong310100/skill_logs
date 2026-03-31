/**
 * ServiceError — Custom error hierarchy cho domain layer
 *
 * [SOLID — Open/Closed Principle]
 * Mở rộng bằng cách tạo subclass mới (NotFoundException, ValidationError...)
 * mà KHÔNG sửa code ServiceError gốc.
 *
 * [SOLID — Liskov Substitution]
 * Mọi subclass đều thay thế được ServiceError — errorHandler middleware
 * chỉ cần kiểm tra `err.statusCode` là xử lý đúng.
 */
export class ServiceError extends Error {
  constructor(message, statusCode = 500) {
    super(message)
    this.name = 'ServiceError'
    this.statusCode = statusCode
  }
}

export class NotFoundException extends ServiceError {
  constructor(entity = 'Resource', id = '') {
    super(`${entity} ${id ? `#${id} ` : ''}không tìm thấy`, 404)
    this.name = 'NotFoundException'
  }
}

export class ValidationError extends ServiceError {
  constructor(message = 'Dữ liệu không hợp lệ') {
    super(message, 400)
    this.name = 'ValidationError'
  }
}
