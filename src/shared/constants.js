export const LOG_LEVEL = Object.freeze({
  INFO: 'INFO',
  WARN: 'WARN',
  ERROR: 'ERROR',
  DEBUG: 'DEBUG',
})

export const AUDIT_ACTION = Object.freeze({
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
})

export const WAL_STATUS = Object.freeze({
  PENDING: 'PENDING',
  COMMITTED: 'COMMITTED',
  UNDONE: 'UNDONE',
})

export const WAL_OPERATION = Object.freeze({
  INSERT: 'INSERT',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  UNDO: 'UNDO',
  REDO: 'REDO',
})

export const PRODUCT_STATUS = Object.freeze({
  ACTIVE: 'active',
  INACTIVE: 'inactive',
})
