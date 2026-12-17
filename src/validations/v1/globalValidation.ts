import { z } from 'zod'

import { orderByRegex, EStatusDelete, allowedTextStatusDelete, ALLOWED_LIMITS } from '~/helpers/paramHelper'

export type TListPaginationQuery = z.infer<typeof listPaginationSchema>
export type TDetailIdParams = z.infer<typeof detailIdSchema>
export type TDeleteBody = z.infer<typeof deleteSchema>

export const booleanSchema = ({
  defaultValue = true,
  nullable = false,
}: {
  defaultValue: boolean
  nullable?: boolean
}) => {
  const schema = z.preprocess(
    (value) => {
      if (typeof value === 'boolean') return value

      if (value === 'true') return true

      if (
        value === '' ||
        value === 'false' ||
        value === 'null'
      ) return false

      return false
    },
    z.boolean().nullable().default(defaultValue)
  )

  return nullable ? schema.nullable().optional() : schema
}

const listPaginationSchema = z.object({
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

const detailIdSchema = z.object({
  id: z.uuid('Id must be a valid UUID')
})

const deleteSchema = z.object({
  permanentDelete: booleanSchema({ defaultValue: true, nullable: false })
})

export default {
  listPaginationSchema,
  detailIdSchema,
  deleteSchema,
}