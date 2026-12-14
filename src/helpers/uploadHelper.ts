import crypto from 'node:crypto'
import path from 'node:path'
import { storage } from '~/configs/storage'

type TMetaUpload = {
  name: string,
  originalFileName: string,
  extension: string,
  mimeType: string,
  size: number,
  path: string,
  checksum: string
}

const folder = (process.env.UPLOAD_PATH ?? 'uploads')
  .replace(/\\/g, '/')
  .replace(/^\/+|\/+$/g, '')
  .replace(/^public\//, '')

export const UPLOAD_PATH = folder
export const UPLOAD_URL_PATH = folder

const normalizeFolder = (folder: string) =>
  path.posix
    .normalize(folder.replace(/\\/g, '/'))
    .replace(/^(\.\.(\/|$))+/, '')
    .replace(/^\/+|\/+$/g, '')

export const fileKey = (f: { path: string; name: string; extension: string }) =>
  path.posix.join(f.path, `${f.name}${f.extension}`)

export const uploadFile = async (file: Express.Multer.File, folder: string): Promise<TMetaUpload> => {
  const meta = {
    name: crypto.randomUUID(),
    originalFileName: file.originalname,
    extension: path.extname(file.originalname).toLowerCase(),
    mimeType: file.mimetype,
    size: Number(file.size),
    path: normalizeFolder(`${UPLOAD_PATH}/${folder}`),
    checksum: crypto.createHash('sha256').update(file.buffer).digest('hex'),
  } as TMetaUpload
  await storage.put(fileKey(meta), file.buffer, file.mimetype)
  return meta
}