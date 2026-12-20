import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import type { Readable } from 'node:stream'
import { Client as MinioClient } from 'minio'
import { buildSignedUrl } from '~/helpers/signedUrlHelper'
import { InternalServer } from '~/helpers/exceptionHelper'
import { UPLOAD_PATH } from '~/helpers/uploadHelper'


export interface StoredFile {
  id: string
  key: string
  originalFileName: string
  mimeType: string
}

export interface StorageDriver {
  put(key: string, buffer: Buffer, mimeType: string): Promise<void>
  getStream(key: string): Promise<Readable>
  remove(key: string): Promise<void>
  getUrl(file: StoredFile, expiresIn: number): Promise<string>
}

const PUBLIC_DIR = 'public'
const PROJECT_ROOT = process.cwd()
const UPLOAD_ROOT = path.resolve(PROJECT_ROOT, PUBLIC_DIR, UPLOAD_PATH)

const resolveLocal = (key: string) => {
  const full = path.resolve(PROJECT_ROOT, PUBLIC_DIR, key)
  if (!full.startsWith(UPLOAD_ROOT + path.sep) && full !== UPLOAD_ROOT) {
    throw new InternalServer('Invalid file key')
  }
  return full
}

const parseEndpoint = (value: string) => {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new InternalServer(
      `Invalid MINIO_PUBLIC_ENDPOINT "${value}". Use a full URL, e.g. https://files.contoh.com`,
    )
  }

  const useSSL = url.protocol === 'https:'
  return {
    endPoint: url.hostname,
    port: url.port ? Number(url.port) : useSSL ? 443 : 80,
    useSSL,
  }
}

const localDriver: StorageDriver = {
  async put(key, buffer) {
    const full = resolveLocal(key)
    await fsp.mkdir(path.dirname(full), { recursive: true })
    await fsp.writeFile(full, buffer)
  },
  async getStream(key) {
    const full = resolveLocal(key)
    await fsp.access(full)
    return fs.createReadStream(full)
  },
  async remove(key) {
    await fsp.rm(resolveLocal(key), { force: true })
  },
  async getUrl(file, expiresIn) {
    return buildSignedUrl(file.key, expiresIn)
  },
}

const createMinioDriver = (): StorageDriver => {
  const client = new MinioClient({
    endPoint: process.env.MINIO_ENDPOINT!,
    port: Number(process.env.MINIO_PORT ?? 9000),
    useSSL: process.env.MINIO_USE_SSL === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY!,
    secretKey: process.env.MINIO_SECRET_KEY!,
  })
  const bucket = process.env.MINIO_BUCKET!

  const presignClient = process.env.MINIO_PUBLIC_ENDPOINT
    ? new MinioClient({
      ...parseEndpoint(process.env.MINIO_PUBLIC_ENDPOINT),
      accessKey: process.env.MINIO_ACCESS_KEY!,
      secretKey: process.env.MINIO_SECRET_KEY!,
      region: process.env.MINIO_REGION ?? 'us-east-1',
    })
    : client

  return {
    async put(key, buffer, mimeType) {
      await client.putObject(bucket, key, buffer, buffer.length, {
        'Content-Type': mimeType,
      })
    },
    async getStream(key) {
      return client.getObject(bucket, key)
    },
    async remove(key) {
      await client.removeObject(bucket, key)
    },
    async getUrl(file, expiresIn) {
      return presignClient.presignedGetObject(bucket, file.key, expiresIn, {
        'response-content-type': file.mimeType,
        'response-content-disposition':
          `inline; filename*=UTF-8''${encodeURIComponent(file.originalFileName)}`,
      })
    },
  }
}

export const storage: StorageDriver =
  process.env.UPLOAD_DISK === 'minio' ? createMinioDriver() : localDriver
