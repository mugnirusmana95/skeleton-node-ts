import cron, { ScheduledTask } from 'node-cron'
import { cronConfig } from '~/configs/cron'
import { logger } from '~/configs/logger'
import { TCronJob } from '~/crons'
import { CronLog, EStatusCronLog } from '~/entities/cronLogEntity'
import repository from '~/repositories'

const tasks: ScheduledTask[] = []

export const registerCronJobs = (jobs: TCronJob[]) => {
  console.log(`[CRON] CONFIGURATION ====================================================`)
  if (!cronConfig.enabled) {
    console.log('[CRON] is disabled. Crons will not start.\n')
    return
  }

  for (const { handle, meta } of jobs) {
    if (!meta.execute) {
      console.log(`[CRON][${meta.name}] registerd (${meta.expression}), but will not executed`)
      continue
    }

    if (!cron.validate(meta.expression)) {
      console.log(`[CRON][${meta.name}] invalid expression: ${meta.expression}`)
      continue
    }

    let running = false

    const task = cron.schedule(
      meta.expression,
      async () => {
        console.log('')
        if (running) {
          logger.warn(`[CRON][${meta.name}] skipped, previous run still in progress`)
          return
        }

        running = true

        const startedAt = new Date()
        let status = EStatusCronLog.RUNNING
        let error: unknown = null
        let cronLog: CronLog | null = null

        try {
          try {
            console.log(`[CRON][CRON_LOGS] creating cron with name ${meta.name}`)
            cronLog = await repository.create(CronLog, {
              name: meta.name,
              status,
              startedAt,
            })
          } catch (err) {
            console.log(`[CRON][CRON_LOGS][${meta.name}] creating cron, failed with error `, err)
            logger.error({ err }, `[CRON][${meta.name}] failed to insert log`)
          }

          console.log(`[CRON][${meta.name}] started `)
          logger.info(`[CRON][${meta.name}] started`)

          try {
            await handle()
            status = EStatusCronLog.SUCCESS
          } catch (err) {
            status = EStatusCronLog.FAILED
            error = err
            console.log(`[CRON][${meta.name}] finished, failed `, err)
            logger.error({ err }, `[CRON][${meta.name}] failed`)
          }

          const finishedAt = new Date()
          const durationMs = finishedAt.getTime() - startedAt.getTime()

          if (status === EStatusCronLog.SUCCESS) {
            console.log(`[CRON][${meta.name}] finished in ${durationMs}ms`)
            logger.info(`[CRON][CRON_LOGS][${meta.name}] finished in ${durationMs}ms`)
          }

          if (cronLog) {
            try {
              await repository.updateBy(CronLog,
                { field: 'id', value: cronLog.id },
                {
                  status,
                  finishedAt,
                  durationMs,
                  ...serializeError(error),
                },
              )
            } catch (err) {
              console.log(`[CRON][CRON_LOGS][${meta.name}] failed to update log `, err)
              logger.error({ err }, `[CRON][${meta.name}] failed to update log`)
            }
          }
        } finally {
          running = false
          console.log('')
        }
      },
      { name: meta.name, timezone: cronConfig.timezone },
    )

    tasks.push(task)
    console.log(`[CRON][${meta.name}] registered (${meta.expression})`)
  }

  const msg = {
    plural: tasks.length > 1 ? 's' : '',
    tobe: tasks.length > 1 ? 'are' : 'is'
  }

  console.log(`${tasks.length} cron${msg.plural} ${msg.tobe} running\n`)
}

export const stopCronJobs = async () => {
  await Promise.all(tasks.map((task) => task.stop()))
  tasks.length = 0
}

export const serializeError = (error: unknown) => {
  if (error === null || error === undefined) return {}

  if (error instanceof Error) {
    return {
      errorName: error.name,
      errorMessage: error.message,
      errorStack: error.stack?.slice(0, 10000),
    }
  }

  return {
    errorName: 'UnknownError',
    errorMessage: typeof error === 'string' ? error : JSON.stringify(error),
  }
}