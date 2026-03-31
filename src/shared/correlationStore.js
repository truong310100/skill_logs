import { AsyncLocalStorage } from 'node:async_hooks'

const correlationStore = new AsyncLocalStorage()

export function getCorrelationId() {
  return correlationStore.getStore()?.correlationId || null
}

export default correlationStore
