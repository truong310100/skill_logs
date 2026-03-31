import sequelize from '../../../config/database.js'
import defineProductModel from './ProductModel.js'
import defineAuditLogModel from './AuditLogModel.js'
import defineSystemLogModel from './SystemLogModel.js'
import defineWalLogModel from './WalLogModel.js'

const Product = defineProductModel(sequelize)
const AuditLog = defineAuditLogModel(sequelize)
const SystemLog = defineSystemLogModel(sequelize)
const WalLog = defineWalLogModel(sequelize)

export { sequelize, Product, AuditLog, SystemLog, WalLog }
