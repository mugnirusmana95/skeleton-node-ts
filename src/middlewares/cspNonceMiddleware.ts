import crypto from 'node:crypto'
import type { RequestHandler } from 'express'

export const cspNonce: RequestHandler = (req, res, next) => {
  res.locals.cspNonce = crypto.randomBytes(16).toString('base64')
  next()
}