import helmet from 'helmet'
import type { Response } from 'express'

export const helmetMiddleware = helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'script-src': [
        "'self'",
        'https://code.jquery.com',
        (req, res) => `'nonce-${(res as unknown as Response).locals.cspNonce}'`,
      ],
      'style-src': ["'self'", "'unsafe-inline'"],
    },
  },
})