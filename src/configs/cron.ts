export const cronConfig = {
  get timezone() {
    return process.env.CRON_TIMEZONE ?? 'Asia/Jakarta'
  },
  get enabled() {
    return process.env.CRON_ENABLED !== 'false'
  },
}