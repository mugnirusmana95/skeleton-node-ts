import multer from 'multer'
import { RequestHandler } from 'express'
import { UnprocessableEntity } from '~/helpers/exceptionHelper'

export const MAX_FILE_SIZE =
  Number(process.env.UPLOAD_MAX_FILE_SIZE_MB ?? 5) * 1024 * 1024
export const MAX_FILES = Number(process.env.UPLOAD_MAX_FILES ?? 0)

export const MIME = {
  image: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  document: [
    'application/pdf',
    'application/msword',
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
    fileSize: undefined,
    files: MAX_FILES > 0 ? MAX_FILES : undefined,
  },
})

export const handleUploadError = (
  middleware: RequestHandler
): RequestHandler => {
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) {
        return next()
      }

      if (err instanceof multer.MulterError) {
        const messages: Record<string, string> = {
          LIMIT_FILE_SIZE: 'File size exceeds the maximum allowed size',
          LIMIT_FILE_COUNT: 'Too many files uploaded',
          LIMIT_UNEXPECTED_FILE: 'Unexpected file field',
          LIMIT_PART_COUNT: 'Too many multipart fields',
          LIMIT_FIELD_COUNT: 'Too many text fields',
          LIMIT_FIELD_KEY: 'Field name is too long',
          LIMIT_FIELD_VALUE: 'Field value is too long',
        }

        const field = err.field ?? 'file'
        const message = messages[err.code] ?? err.message

        return next(
          new UnprocessableEntity('Error validation', {
            object: { [field]: message },
            array: [{ field, message }],
          })
        )
      }

      return next(err)
    })
  }
}