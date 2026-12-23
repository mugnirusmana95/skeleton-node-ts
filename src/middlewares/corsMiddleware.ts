import cors, { type CorsOptions } from 'cors'

const allowedOrigins = (process.env.ALLOWED_CORS_ORIGINS ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true)
    }
    return callback(null, false)
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Timezone',
    'X-Locale',
    'X-Theme-Mode',
    'X-Theme-Name',
  ],
  maxAge: 86400,
}

export const corsMiddleware = cors(corsOptions)