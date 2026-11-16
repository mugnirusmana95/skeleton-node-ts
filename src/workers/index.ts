import { Job, Worker } from 'bullmq'

import { REDIS_ENABLED } from '~/configs/redis'
import { EStatusJob, JobQueue } from '~/entities/jobQueueEntity'
import repository from '~/repositories'

import { createSendEmailWorker } from '~/workers/sendEmailWorker'

const workers: Worker[] = []

export const updateJobQueue = async (
  job: Job,
  {
    date,
    dateName
  }: {
    date?: Date | undefined,
    dateName?: "executedAt" | "scheduledAt" | "completedAt" | null
  },
  status: EStatusJob
) => {
  const jobId = String(job.id)
  const attemptsMade = job.attemptsMade
  const opts = job.opts
  const payload = job.data

  const updatedPayload = {
    attemptsMade,
    opts,
    payload
  }

  let queuePayload = {
    status,
    payload: JSON.stringify(updatedPayload),
  }

  if (dateName) {
    queuePayload = {
      ...queuePayload,
      [dateName]: date
    }
  }

  await repository.updateBy(JobQueue, {
    field: 'jobId',
    value: jobId,
  }, {
    ...queuePayload,
    updatedAt: date
  })
}

export const startWorkers = async () => {
  console.log(`[WORKER] CONFIGURATION ==================================================`)
  if (!REDIS_ENABLED) {
    console.log('Redis is disabled. Workers will not start.\n')
    return
  }

  if (workers.length > 0) {
    console.log('Workers already running')
    return
  }

  workers.push(
    createSendEmailWorker(),
  )

  await Promise.all(
    workers.map((worker) => {
      console.log(`[WORKER][${worker.name}] is registered`)
      return worker.waitUntilReady()
    }),
  )

  console.log(`${workers.length} workers are running\n`)
}

export const stopWorkers = async () => {
  await Promise.all(workers.map((worker) => worker.close()))
  workers.length = 0

  console.log('All workers stopped')
}