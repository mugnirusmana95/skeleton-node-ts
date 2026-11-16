import { SendEmailQueue } from "~/queues/sendEmailQueue"

export const sampleCron = async () => {
  console.log(`[CRON][SAMPLE_CRON] running...`)

  //create jobQueue
  await SendEmailQueue.dispatch({
    to: 'sample@mail.com',
    message: 'Sample Message',
    subject: 'Sample Subject'
  })
}