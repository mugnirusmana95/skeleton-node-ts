import multer from 'multer'

const MAX_FILE_SIZE =
  Number(process.env.UPLOAD_MAX_FILE_SIZE_MB ?? 5) * 1024 * 1024
const MAX_FILES = Number(process.env.UPLOAD_MAX_FILES ?? 0)

export const MIME = {
  image: ['image/jpeg', 'image/png', 'image/webp'],
  document: [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  excel: [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
  ],
} as const

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES > 0 ? MAX_FILES : undefined,
  },
})