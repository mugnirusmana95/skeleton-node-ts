import { z } from 'zod'

import repository from '~/repositories'
import { MenuMeta } from '~/entities/menuMetaEntity'
import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'

export type TCreateMenuMetaBody = z.infer<typeof createMenuMetaSchema>
export type TUpdateMenuMetaBody = z.infer<typeof updateMenuMetaSchema>

const createMenuMetaSchema = z.object({
  name: z
    .string('Name must be a string')
    .min(1, 'Name is required'),

  isActive: z.boolean().optional().default(true),

  options: z.array(
    z.object({
      name: z
        .string('Option name must be a string')
        .min(1, 'Option name is required'),

      additionalPrice: z
        .number('Option additional price must be a number')
        .refine((value) => !Number.isNaN(value), 'Option additional price is required'),

      isActive: z.boolean().optional().default(true),
    })
  )
}).superRefine(async (data, ctx) => {
  const { name, options } = data

  const nameExist = await repository.findBy(MenuMeta, {
    field: 'name',
    value: name,
    withDeleted: true
  })
  if (nameExist) {
    ctx.addIssue({
      code: 'custom',
      path: ['name'],
      message: `Name already exist`,
    })
  }

  for (const [index, item] of options.entries()) {
    const nameExist = await repository.findBy(MenuMetaOption, {
      field: 'name',
      value: item.name,
      withDeleted: true
    })
    if (nameExist) {
      ctx.addIssue({
        code: 'custom',
        path: ['options', index, 'name'],
        message: `Option name already exist`,
      })
    }
  }
})

const updateMenuMetaSchema = z.object({
  id: z.uuid('Id must be an UUID'),

  name: z
    .string('Name must be a string')
    .min(1, 'Name is required'),

  isActive: z.boolean().optional().default(true),

  options: z.array(
    z.object({
      id: z.uuid('Id must be an UUID').nullable().optional().or(z.literal('')),

      name: z
        .string('Option name must be a string')
        .min(1, 'Option name is required'),

      additionalPrice: z
        .number('Option additional price must be a number')
        .refine((value) => !Number.isNaN(value), 'Option additional price is required'),

      isActive: z.boolean().optional().default(true),
    })
  )
}).superRefine(async (data, ctx) => {
  const { id, name, options } = data
  const nameExist = await repository.findByExceptBy(
    MenuMeta,
    { field: 'name', value: name, withDeleted: true },
    { field: 'id', value: id },
  )

  if (nameExist) {
    ctx.addIssue({
      code: 'custom',
      path: ['name'],
      message: `Name already exist`,
    })
  }

  for (const [index, item] of options.entries()) {
    if (item.id) {
      const nameExist = await repository.findByExceptBy(
        MenuMetaOption,
        { field: 'name', value: item.name, withDeleted: true },
        { field: 'id', value: item.id },
      )
      if (nameExist) {
        ctx.addIssue({
          code: 'custom',
          path: ['options', index, 'name'],
          message: `Option name already exist`,
        })
      }
    } else {
      const nameExist = await repository.findBy(
        MenuMetaOption,
        { field: 'name', value: item.name, withDeleted: true },
      )
      if (nameExist) {
        ctx.addIssue({
          code: 'custom',
          path: ['options', index, 'name'],
          message: `Option name already exist`,
        })
      }
    }
  }
})

export default {
  createMenuMetaSchema,
  updateMenuMetaSchema,
}