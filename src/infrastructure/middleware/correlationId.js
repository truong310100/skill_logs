import { v4 as uuidv4 } from 'uuid'
import correlationStore from '../../shared/correlationStore.js'

/**
 * Correlation ID Middleware — Tạo + propagate UUID xuyên suốt request lifecycle
 *
 * Dùng AsyncLocalStorage để mọi service/repository/logger trong cùng 1 request
 * đều access được correlationId mà KHÔNG cần truyền qua tham số.
 *
 * [Cross-cutting Concern] Trace request từ đầu đến cuối cho debugging.
 */
export default function correlationIdMiddleware(req, res, next) {
  const correlationId = req.headers['x-correlation-id'] || uuidv4()
  res.setHeader('x-correlation-id', correlationId)

  correlationStore.run({ correlationId }, () => {
    next()
  })
}
