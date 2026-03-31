import 'dotenv/config'
import sequelize from './src/config/database.js'
import { createApp } from './src/app.js'

const PORT = process.env.APP_PORT || 3000

async function bootstrap() {
  try {
    await sequelize.authenticate()
    console.log('✅ Database connected')

    await sequelize.sync()
    console.log('✅ Database synced (4 tables ready)')

    const app = await createApp()

    app.listen(PORT, () => {
      console.log('✅ Server running → http://localhost:' + PORT)
    })
  } catch (error) {
    console.error('❌ Bootstrap failed:', error.message)
    process.exit(1)
  }
}

bootstrap()
