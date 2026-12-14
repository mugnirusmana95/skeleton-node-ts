import type { RequestHandler } from 'express'
import { rateLimit, ipKeyGenerator, type Options } from 'express-rate-limit'
import { RedisStore } from 'rate-limit-redis'
import { getRedis, REDIS_ENABLED, REDIS_PREFIX } from '~/configs/redis'

export const RATE_LIMIT_ENABLED = process.env.RATE_LIMIT_ENABLED === 'true'

const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS ?? 15 * 60 * 1000)

const passthrough: RequestHandler = (req, res, next) => next()

const createStore = (prefix: string) => {
  if (!REDIS_ENABLED) return undefined

  const redis = getRedis()

  return new RedisStore({
    prefix: `${REDIS_PREFIX}:rl:${prefix}:`,
    sendCommand: (command: string, ...args: string[]) =>
      redis.call(command, ...args) as Promise<any>,
  })
}

const createLimiter = (
  name: string,
  limit: number,
  extra: Partial<Options> = {},
): RequestHandler => {
  if (!RATE_LIMIT_ENABLED) return passthrough

  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    store: createStore(name),
    passOnStoreError: true,
    skip: (req) => req.path === '/health',
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        message: 'Terlalu banyak permintaan, coba lagi nanti.',
      })
    },
    ...extra,
  })
}

export const globalLimiter = createLimiter(
  'global',
  Number(process.env.RATE_LIMIT_MAX ?? 100),
)

export const authLimiter = createLimiter(
  'auth',
  Number(process.env.RATE_LIMIT_AUTH_MAX ?? 10),
  { skipSuccessfulRequests: true },
)

export const otpRequestLimiter = createLimiter(
  'otp-request',
  Number(process.env.RATE_LIMIT_OTP_MAX ?? 3),
  {
    windowMs: 60 * 60 * 1000,
    keyGenerator: (req) => {
      const email = String(req.body?.email ?? '').trim().toLowerCase()
      return `${ipKeyGenerator(req.ip ?? '')}:${email}`
    },
  },
)