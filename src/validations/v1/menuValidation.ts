import { z } from 'zod'
import { imageFile } from '~/validations/v1/fileValidation'
import { booleanSchema } from '~/validations/v1/globalValidation'
import repository from '~/repositories'
import { Menu } from '~/entities/menuEntity'

export type TCreateMenuBody = z.infer<typeof createSchema>
export type TUpdateMenuBody = z.infer<typeof updateSchema>

const createSchema = z.object({
  categoryId: z.uuid('Category must be an UUID').optional().nullable(),

  name: z
    .string('Name must be a string')
    .min(1, 'Name is required'),

  slug: z
    .string('Slug must be a string')
    .min(1, 'Slug is required'),

  image: imageFile.optional().nullable(),

  basePrice: z
    .string('Base price must be a number')
    .min(1, 'Base price is required'),

  realPrice: z
    .string('Real price must be a number')
    .min(1, 'Real price is required'),

  isActive: booleanSchema(),

  description: z
    .string('Description must be a string')
    .optional()
    .nullable(),
}).superRefine(async (data, ctx) => {
  const { name, basePrice, realPrice, slug } = data
  const base = Number(basePrice)
  const real = Number(realPrice)

  if (!Number.isNaN(base) && !Number.isNaN(real) && real > base) {
    ctx.addIssue({
      code: 'custom',
      path: ['basePrice'],
      message: `Base price must be greater or equels to real price`,
    })

    ctx.addIssue({
      code: 'custom',
      path: ['realPrice'],
      message: `Real price must be lower or equels to base price`,
    })
  }

  if (name) {
    const checkName = await repository.findBy(Menu, {
      field: 'name',
      value: name,
      withDeleted: true,
    })

    if (checkName) {
      ctx.addIssue({
        code: 'custom',
        path: ['name'],
        message: 'Name already exist',
      })
    }
  }

  if (slug) {
    const checkSlug = await repository.findBy(Menu, {
      field: 'slug',
      value: slug,
      withDeleted: true,
    })

    if (checkSlug) {
      ctx.addIssue({
        code: 'custom',
        path: ['slug'],
        message: 'Slug already exist, use another Name to regenerate another slug',
      })
    }
  }
})

const updateSchema = z.object({
  id: z.uuid('Id must be an UUID'),

  categoryId: z.uuid('Category must be an UUID').optional().nullable(),

  name: z
    .string('Name must be a string')
    .min(1, 'Name is required'),

  image: imageFile.optional().nullable(),

  basePrice: z
    .string('Base price must be a number')
    .min(1, 'Base price is required'),

  realPrice: z
    .string('Real price must be a number')
    .min(1, 'Real price is required'),

  isActive: booleanSchema(),

  description: z
    .string('Description must be a string')
    .optional()
    .nullable(),
}).superRefine(async (data, ctx) => {
  const { id, name, basePrice, realPrice } = data

  const base = Number(basePrice)
  const real = Number(realPrice)

  if (!Number.isNaN(base) && !Number.isNaN(real) && real > base) {
    ctx.addIssue({
      code: 'custom',
      path: ['basePrice'],
      message: `Base price must be greater or equels to real price`,
    })

    ctx.addIssue({
      code: 'custom',
      path: ['realPrice'],
      message: `Real price must be lower or equels to base price`,
    })
  }

  const checkName = await repository.findByExceptBy(Menu, {
    field: 'name',
    value: name,
    withDeleted: true
  }, {
    field: 'id',
    value: id
  })
  if (checkName) {
    ctx.addIssue({
      code: 'custom',
      path: ['name'],
      message: `Name already exist`,
    })
  }
})

export default {
  createSchema,
  updateSchema
}