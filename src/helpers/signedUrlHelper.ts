import crypto from 'node:crypto'
import { UPLOAD_PATH } from '~/helpers/uploadHelper'
import { InternalServer } from '~/helpers/exceptionHelper'

const SECRET = process.env.UPLOAD_URL_SECRET!

const sign = (key: string, expires: number) =>
  crypto.createHmac('sha256', SECRET).update(`${key}.${expires}`).digest('hex')

export const buildSignedUrl = (key: string, expiresIn: number) => {
  const prefix = `${UPLOAD_PATH}/`
  if (!key.startsWith(prefix)) {
    throw new InternalServer(`Invalid file key "${key}", expected to start with "${prefix}"`)
  }

  const expires = Math.floor(Date.now() / 1000) + expiresIn
  const base = (process.env.DOMAIN ?? '').replace(/\/+$/, '')

  const urlPath = key.split('/')
    .map(encodeURIComponent)
    .join('/')

  return `${base}/${urlPath}?expires=${expires}&signature=${sign(key, expires)}`
}

export const verifySignedUrl = (key: string, expires: unknown, signature: unknown) => {
  const exp = Number(expires)
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false

  const expected = Buffer.from(sign(key, exp), 'hex')
  const actual = Buffer.from(String(signature ?? ''), 'hex')
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual)
}