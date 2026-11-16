import 'reflect-metadata'
import 'dotenv/config'
import express from 'express'
import cookieParser from 'cookie-parser'

import { AppDataSource } from '~/configs/dataSource'

import { errorMiddleware } from '~/middlewares/errorMiddleware'
import { languageMiddleware } from './middlewares/languageMiddleware'
import { routeNotFoundMiddleware } from './middlewares/routeNotFoundMiddleware'
import { timezoneMiddleware } from './middlewares/timezoneMiddleware'

import routesV1 from '~/routes/v1'

import { startCronJobs, stopCronJobs } from '~/crons'
import { startWorkers, stopWorkers } from '~/workers'

const app = express()
const PORT = process.env.PORT || 3000
const MODE = String(process.env.MODE)
const MODE_ALLOWED = ['localhost', 'development', 'staging', 'production']

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

app.use(languageMiddleware)
app.use(timezoneMiddleware)

app.use('/api/v1', routesV1)

app.use(routeNotFoundMiddleware)
app.use(errorMiddleware)

if (!MODE || !MODE_ALLOWED.includes(MODE)) {
  console.error(`APP Is Not Running, env.MODE only allowed: ${MODE_ALLOWED.join(', ')}`)
  process.exit(1)
}

AppDataSource.initialize()
  .then(async () => {
    console.log('PostgreSQL database connection success via TypeORM!\n')

    await startCronJobs()
    await startWorkers()
    const server = app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`)
    })

    let shuttingDown = false

    const shutdown = async (signal: string) => {
      if (shuttingDown) return
      shuttingDown = true
      console.log(`${signal} gotten, stopping apps...`)

      setTimeout(() => process.exit(1), 10_000).unref()

      await stopCronJobs()
      await stopWorkers()
      server.close(async () => {
        if (AppDataSource.isInitialized) await AppDataSource.destroy()
        process.exit(0)
      })
    }

    process.on('SIGTERM', () => shutdown('SIGTERM'))
    process.on('SIGINT', () => shutdown('SIGINT'))
  })
  .catch((error) => {
    console.error('Error database connection:', error)
    process.exit(1)
  })