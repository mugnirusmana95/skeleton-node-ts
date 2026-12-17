import { z } from 'zod'
import { imageFile } from '~/validations/v1/fileValidation'
import repository from '~/repositories'
import { MenuCategory } from '~/entities/menuCategoryEntity'

export type TCreateMenuCategoryBody = z.infer<typeof createMenuCategorySchema>
export type TUpdateMenuCategoryBody = z.infer<typeof updateMenuCategorySchema>

const createMenuCategorySchema = z.object({
  name: z
    .string('Name must be a string')
    .min(1, 'Name is required'),

  slug: z
    .string('Slug must be a string')
    .min(1, 'Slug is required'),

  image: imageFile.optional().nullable(),

  isActive: z.preprocess(
    (value) => {
      if (value === 'true') return true
      if (value === 'false') return false

      return value
    },
    z.boolean().default(true)
  ),

  description: z
    .string('Description must be a string')
    .optional()
    .nullable(),
}).superRefine(async (data, ctx) => {
  const { name, slug } = data

  if (name) {
    const checkName = await repository.findBy(MenuCategory, {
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
    const checkSlug = await repository.findBy(MenuCategory, {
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

const updateMenuCategorySchema = z.object({
  id: z.uuid('Id must be an UUID'),

  name: z
    .string('Name must be a string')
    .min(1, 'Name is required'),

  image: imageFile.optional().nullable(),

  isActive: z.preprocess(
    (value) => {
      if (value === 'true') return true
      if (value === 'false') return false

      return value
    },
    z.boolean().default(true)
  ),

  description: z
    .string('Description must be a string')
    .optional()
    .nullable(),
}).superRefine(async (data, ctx) => {
  const { id, name } = data

  const checkName = await repository.findByExceptBy(MenuCategory, {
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
  createMenuCategorySchema,
  updateMenuCategorySchema
}