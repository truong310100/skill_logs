import { getCorrelationId } from '../../shared/correlationStore.js'

export default class SystemLogger {
  constructor(systemLogModel) {
    this.SystemLog = systemLogModel
  }

  async log(level, category, message, metadata = {}) {
    const correlationId = getCorrelationId()
    await this.SystemLog.create({
      level,
      category,
      message,
      metadata: typeof metadata === 'string' ? metadata : JSON.stringify(metadata),
      correlation_id: correlationId,
    })
  }

  async info(category, message, metadata) {
    return this.log('INFO', category, message, metadata)
  }

  async warn(category, message, metadata) {
    return this.log('WARN', category, message, metadata)
  }

  async error(category, message, metadata) {
    return this.log('ERROR', category, message, metadata)
  }

  async debug(category, message, metadata) {
    return this.log('DEBUG', category, message, metadata)
  }
}
