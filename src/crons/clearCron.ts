import moment from 'moment'
import { AppDataSource } from '~/configs/dataSource'
import { CronLog } from '~/entities/cronLogEntity'
import repository from '~/repositories'

export const clearCron = async () => {
  const autoClearCronInMonth = Number(process.env.AUTO_CLEAR_CRON_DATA_IN_MONTH) || 0

  const date = moment().subtract(autoClearCronInMonth, 'months').toDate()

  console.log(`[CRON][CLEAR_CRON] getting cron for 5 months ago`)

  const getTotalCron = await repository.count(CronLog, {
    where: {
      condition: 'cronLog.createdAt <= :date',
      value: { date }
    }
  })

  if (getTotalCron > 0) {
    console.log(`[CRON][CLEAR_CRON] found, ${getTotalCron} crons for deleted`)
    console.log(`[CRON][CLEAR_CRON] deleting...`)

    await repository.deleted(CronLog, {
      where: {
        condition: 'cronLog.createdAt <= :date',
        value: { date }
      }
    })

    console.log(`[CRON][CLEAR_CRON] ${getTotalCron} crons deleted`)
  } else {
    console.log(`[CRON][CLEAR_CRON] no cron found for deleted`)
  }
}