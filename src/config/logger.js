import log4js from 'log4js'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

log4js.configure({
  appenders: {
    dateFile: {
      type: 'dateFile',
      filename: path.join(__dirname, '../../logs/log'),
      pattern: 'yyyy-MM-dd.log',
      compress: false,
      alwaysIncludePattern: true,
      maxLogSize: 100 * 1024 * 1024, // 100MB
      numBackups: 100,
      layout: {
        type: 'pattern',
        pattern: '{"time":"%d{ISO8601}","level":"%p","data":%m}',
      },
    },
    console: { type: 'console' },
  },
  categories: {
    default:  { appenders: ['dateFile', 'console'], level: 'info' },
    error:    { appenders: ['dateFile', 'console'], level: 'error' },
    response: { appenders: ['dateFile', 'console'], level: 'info' },
  },
  pm2: false,
  disableClustering: true,
})

export const errLogger = (msg) =>
  log4js.getLogger('error').error(msg)

export const msgLogger = (msg) =>
  log4js.getLogger('response').info(msg)
