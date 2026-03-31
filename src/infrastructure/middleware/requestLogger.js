import { getCorrelationId } from '../../shared/correlationStore.js'
import { LOG_LEVEL } from '../../shared/constants.js'
import { errLogger, msgLogger } from '../../config/logger.js'

export default function requestLoggerMiddleware(systemLogService) {
  return (req, res, next) => {
    const start = Date.now()

    res.on('finish', () => {
      const duration = Date.now() - start
      const level = res.statusCode >= 500 ? LOG_LEVEL.ERROR
        : res.statusCode >= 400 ? LOG_LEVEL.WARN
        : LOG_LEVEL.INFO

      const meta = {
        correlationId: getCorrelationId(),
        request_url: req.originalUrl,
        response_status: res.statusCode,
        response_time: `${duration}ms`,
        ip: req.ip,
        ...(req.method !== 'GET' && req.body ? { request_body: req.body } : {}),
      }

      // Ghi file log
      if (res.statusCode >= 500) {
        errLogger(JSON.stringify(meta))
      } else {
        msgLogger(JSON.stringify(meta))
      }

      // Ghi DB log
      systemLogService.log(level, 'HTTP', `${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`, meta)
        .catch(() => {})
    })

    next()
  }
}
