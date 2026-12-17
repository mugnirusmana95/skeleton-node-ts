import { z } from 'zod'
import { orderByRegex, EStatusDelete, allowedTextStatusDelete, ALLOWED_LIMITS } from '~/helpers/paramHelper'
import { MIME, MAX_FILE_SIZE } from "~/configs/upload"
import { booleanSchema } from '~/validations/v1/globalValidation'

const MB = 1024 * 1024

const baseFile = z.object(
  {
    originalname: z.string(),
    mimetype: z.string(),
    size: z.number(),
    buffer: z.instanceof(Buffer),
  },
  {
    error: (issue) =>
      issue.input === undefined ? 'File is required' : 'Invalid file',
  },
)

export type TUploadedFile = z.infer<typeof baseFile>

const createFileSchema = (opts: {
  mimes: readonly string[]
  maxSize: number
  label: string
}) =>
  baseFile
    .extend({
      mimetype: z.string(),
      size: z.number(),
    })
    .superRefine((file, ctx) => {
      if (!opts.mimes.includes(file.mimetype)) {
        ctx.addIssue({
          code: 'custom',
          message: `File type must be ${opts.label}`,
        })

        return
      }

      if (file.size > opts.maxSize) {
        ctx.addIssue({
          code: 'custom',
          message: `File size must be at most ${opts.maxSize / MB} MB`,
        })
      }
    })

export const imageFile = createFileSchema({
  mimes: MIME.image,
  maxSize: MAX_FILE_SIZE,
  label: 'JPG, JPEG, PNG or WEBP',
})

export const documentFile = createFileSchema({
  mimes: MIME.document,
  maxSize: MAX_FILE_SIZE,
  label: 'PDF, Document (.doc / .docx)',
})

export const excelFile = createFileSchema({
  mimes: MIME.excel,
  maxSize: MAX_FILE_SIZE,
  label: 'Excel (.xlsx / .xls)',
})

export const uploadImageSchema = z.object({ file: imageFile })
export const uploadDocumentSchema = z.object({ file: documentFile })

export type TListFileQuery = z.infer<typeof listFileSchema>
export type TDetailFileParams = z.infer<typeof detailFileSchema>
export type TActivationFileBody = z.infer<typeof activationFileSchema>

const listFileSchema = z.object({
  page: z.coerce
    .number('Page must be a number')
    .int('Page must be an integer')
    .min(1, 'Page minimum 1'),

  limit: z.coerce
    .number('Limit must be a number')
    .int('Limit delete must be an integer'),

  search: z.string().optional(),

  orderBy: z
    .string()
    .regex(orderByRegex, 'Order by invalid format. Example: orderBy:name,ASC or orderBy:name,ASC|createdAt,DESC')
    .optional(),

  statusDelete: z
    .preprocess(
      (val) => (val !== undefined && val !== '' ? Number(val) : EStatusDelete.NONE),
      z.enum(EStatusDelete, {
        message: `Status delete allowed value: ${allowedTextStatusDelete}`
      })
    )
    .optional(),
}).superRefine(async (data, ctx) => {
  const { limit } = data

  if (!ALLOWED_LIMITS.includes(limit as (typeof ALLOWED_LIMITS)[number])) {
    ctx.addIssue({
      code: 'custom',
      path: ['limit'],
      message: `Limit must be one of: ${ALLOWED_LIMITS.join(', ')}`,
    })
  }
})

const detailFileSchema = z.object({
  id: z.uuid('Id must be a valid UUID')
})

const activationFileSchema = z.object({
  id: z.uuid('Id must be a valid UUID'),

  isActive: booleanSchema({ defaultValue: true, nullable: true }),
})

export default {
  listFileSchema,
  detailFileSchema,
  activationFileSchema,
}