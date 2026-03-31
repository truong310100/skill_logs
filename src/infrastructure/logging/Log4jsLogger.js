import { errLogger, msgLogger } from '../../config/logger.js'
import { getCorrelationId } from '../../shared/correlationStore.js'

export default class Log4jsLogger {
  info(category, message, meta = {}) {
    msgLogger(JSON.stringify({ correlationId: getCorrelationId(), category, message, ...meta }))
  }

  warn(category, message, meta = {}) {
    msgLogger(JSON.stringify({ correlationId: getCorrelationId(), category, level: 'WARN', message, ...meta }))
  }

  error(category, message, meta = {}) {
    errLogger(JSON.stringify({ correlationId: getCorrelationId(), category, message, ...meta }))
  }

  debug(category, message, meta = {}) {
    msgLogger(JSON.stringify({ correlationId: getCorrelationId(), category, level: 'DEBUG', message, ...meta }))
  }
}
