import { z } from 'zod'

import {
  orderByRegex,
  EStatusDelete,
  allowedTextStatusDelete,
  ALLOWED_LIMITS,
} from '~/helpers/paramHelper'

export type TListQuery = z.infer<typeof listSchema>
export type TListPaginationQuery = z.infer<typeof listPaginationSchema>
export type TDetailIdParams = z.infer<typeof detailIdSchema>
export type TDeleteBody = z.infer<typeof deleteSchema>

export const booleanSchema = (required: boolean = true) =>
  z.preprocess((value) => {
    if (typeof value === 'boolean') return value
    if (value === 'true') return true
    if (value === 'false') return false

    return required ? undefined : false
  }, z.boolean())

const optionalNullableBoolean = z
  .preprocess((val) => {
    if (val === undefined || val === null || val === '') return val
    if (typeof val === 'boolean') return val
    if (typeof val === 'string') {
      const lower = val.toLowerCase()
      if (lower === 'true') return true
      if (lower === 'false') return false
    }
    return undefined
  }, z.boolean().optional().nullable())
  .optional()
  .nullable()

const optionalNullableDate = z
  .preprocess((val) => {
    if (val === undefined || val === null || val === '') return undefined
    return val
  }, z.coerce.date().optional().nullable())
  .optional()
  .nullable()

const validateDateRange = (
  data: { startDate?: Date | null; endDate?: Date | null },
  ctx: z.RefinementCtx
) => {
  const { startDate, endDate } = data

  if (startDate && !endDate) {
    ctx.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: 'End date is required when start date is provided',
    })
  }

  if (!startDate && endDate) {
    ctx.addIssue({
      code: 'custom',
      path: ['startDate'],
      message: 'Start date is required when end date is provided',
    })
  }

  if (startDate && endDate) {
    if (startDate > endDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['startDate'],
        message: 'Start date cannot be greater than end date',
      })
    }

    if (endDate < startDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'End date cannot be less than start date',
      })
    }
  }
}

// Base object tanpa superRefine agar tetap bisa di-.extend()
const baseListSchema = z.object({
  search: z.string().optional().nullable(),

  orderBy: z
    .string()
    .regex(
      orderByRegex,
      'Order by invalid format. Example: orderBy:name,ASC or orderBy:name,ASC|createdAt,DESC'
    )
    .optional()
    .nullable(),

  statusDelete: z
    .preprocess(
      (val) =>
        val !== undefined && val !== null && val !== ''
          ? Number(val)
          : EStatusDelete.NONE,
      z.enum(EStatusDelete, {
        message: `Status delete allowed value: ${allowedTextStatusDelete}`,
      })
    )
    .optional()
    .nullable(),

  code: z.union([z.string(), z.number()]).optional().nullable(),

  isActive: optionalNullableBoolean,

  date: optionalNullableDate,
  startDate: optionalNullableDate,
  endDate: optionalNullableDate,

  roleId: z.string().optional().nullable(),
  countryId: z.string().optional().nullable(),
  provinceId: z.string().optional().nullable(),
  regencyId: z.string().optional().nullable(),
  districtId: z.string().optional().nullable(),
  villageId: z.string().optional().nullable(),
  zipCodeId: z.string().optional().nullable(),
  userId: z.string().optional().nullable(),
  status: z.unknown().optional().nullable(),
  menuCategoryId: z.string().optional().nullable()
})

const listSchema = baseListSchema.superRefine(validateDateRange)

const listPaginationSchema = baseListSchema
  .extend({
    page: z.coerce
      .number('Page must be a number')
      .int('Page must be an integer')
      .min(1, 'Page minimum 1'),

    limit: z.coerce
      .number('Limit must be a number')
      .int('Limit must be an integer'),
  })
  .superRefine((data, ctx) => {
    const { limit } = data

    if (!ALLOWED_LIMITS.includes(limit as (typeof ALLOWED_LIMITS)[number])) {
      ctx.addIssue({
        code: 'custom',
        path: ['limit'],
        message: `Limit must be one of: ${ALLOWED_LIMITS.join(', ')}`,
      })
    }

    validateDateRange(data, ctx)
  })

const detailIdSchema = z.object({
  id: z.uuid('Id must be a valid UUID'),
})

const deleteSchema = z.object({
  permanentDelete: booleanSchema().nullable().optional(),
})

export default {
  listSchema,
  listPaginationSchema,
  detailIdSchema,
  deleteSchema,
}