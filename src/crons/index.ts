import { sampleCron } from '~/crons/sampleCron'
import { clearCron } from '~/crons/clearCron'
import { registerCronJobs } from '~/helpers/cronHelper'

type TCronMeta = {
  name: string
  expression: string
  execute: boolean
}

export type TCronJob = {
  handle: () => Promise<void> | void
  meta: TCronMeta
}

const autoClearCron = (Number(process.env.AUTO_CLEAR_CRON_DATA_IN_MONTH) || 0) !== 0

const cronJobs: TCronJob[] = [
  {
    handle: () => sampleCron(),
    meta: {
      name: 'SAMPLE_CRON',
      expression: '0 0 18 * * *', // every day at 18:00:00 (timezone on .env)
      execute: false, //if true = will execute the sampleCron()
    }
  },
  {
    handle: () => clearCron(),
    meta: {
      name: 'CLEAR_CRON',
      expression: '0 0 2 * * *',
      execute: autoClearCron,
    }
  }
]

export const startCronJobs = async () => registerCronJobs(cronJobs)
export { stopCronJobs } from '~/helpers/cronHelper'
export default cronJobs
