import { z } from 'zod'

import repository from '~/repositories'
import { MenuMeta } from '~/entities/menuMetaEntity'
import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'
import { booleanSchema } from '~/validations/v1/globalValidation'

export type TCreateMenuMetaBody = z.infer<typeof createMenuMetaSchema>
export type TUpdateMenuMetaBody = z.infer<typeof updateMenuMetaSchema>

const validateOptionSequences = async (
  options: {
    id?: string | null
    sequence: number
  }[],
  menuMetaId?: string
) => {
  const issues: {
    index: number
    message: string
  }[] = []

  const sequenceMap = new Map<number, number[]>()

  for (const [index, item] of options.entries()) {
    const indexes = sequenceMap.get(item.sequence) ?? []
    indexes.push(index)
    sequenceMap.set(item.sequence, indexes)
  }

  for (const [sequence, indexes] of sequenceMap) {
    if (indexes.length > 1) {
      indexes.forEach((index) => {
        issues.push({
          index,
          message: 'Option sequence already exists',
        })
      })

      continue
    }
  }

  if (!menuMetaId) {
    return issues
  }

  const incomingOptionIds = new Set(
    options.flatMap((item) => item.id ? [item.id] : [])
  )

  const existingOptions = await repository.get(MenuMetaOption, {
    where: {
      condition: `
        menuMetaOption.menuMetaId = :menuMetaId
      `,
      value: {
        menuMetaId,
      },
    },
    withDeleted: true,
  })

  const remainingOptions = existingOptions.filter(
    (item) => !incomingOptionIds.has(item.id)
  )

  for (const [index, item] of options.entries()) {
    const sequenceExist = remainingOptions.some(
      (existing) => existing.sequence === item.sequence
    )

    if (sequenceExist) {
      issues.push({
        index,
        message: 'Option sequence already exists',
      })
    }
  }

  return issues
}

const createMenuMetaSchema = z.object({
  name: z
    .string('Name must be a string')
    .min(1, 'Name is required'),

  isActive: booleanSchema({ defaultValue: true, nullable: true }),

  options: z.array(
    z.object({
      name: z
        .string('Option name must be a string')
        .min(1, 'Option name is required'),

      additionalPrice: z
        .number('Option additional price must be a number')
        .refine((value) => !Number.isNaN(value), 'Option additional price is required'),

      sequence: z
        .number('Option sequence must be a number')
        .int('Option sequence must be an integer')
        .min(1, 'Option sequence must be at least 1'),

      isActive: booleanSchema({ defaultValue: true, nullable: true }),
    })
  )
    .min(1, 'Options is required')
    .max(20, 'Maximal optis is 20 row data')
}).superRefine(async (data, ctx) => {
  const nameExist = await repository.findBy(MenuMeta, {
    field: 'name',
    value: data.name,
    withDeleted: true,
  })

  if (nameExist) {
    ctx.addIssue({
      code: 'custom',
      path: ['name'],
      message: 'Name already exists',
    })
  }

  for (const [index, item] of data.options.entries()) {
    const nameExist = await repository.findBy(MenuMetaOption, {
      field: 'name',
      value: item.name,
      withDeleted: true,
    })

    if (nameExist) {
      ctx.addIssue({
        code: 'custom',
        path: ['options', index, 'name'],
        message: 'Option name already exists',
      })
    }
  }

  const sequenceIssues = await validateOptionSequences(data.options)

  for (const issue of sequenceIssues) {
    ctx.addIssue({
      code: 'custom',
      path: ['options', issue.index, 'sequence'],
      message: issue.message,
    })
  }
})

const updateMenuMetaSchema = z.object({
  id: z.uuid('Id must be an UUID'),

  name: z
    .string('Name must be a string')
    .min(1, 'Name is required'),

  isActive: booleanSchema({ defaultValue: true, nullable: true }),

  options: z.array(
    z.object({
      id: z.uuid('Id must be an UUID').nullable().optional().or(z.literal('')),

      name: z
        .string('Option name must be a string')
        .min(1, 'Option name is required'),

      additionalPrice: z
        .number('Option additional price must be a number')
        .refine((value) => !Number.isNaN(value), 'Option additional price is required'),

      sequence: z
        .number('Option sequence must be a number')
        .int('Option sequence must be an integer')
        .min(1, 'Option sequence must be at least 1'),

      isActive: booleanSchema({ defaultValue: true, nullable: true }),
    })
  )
    .min(1, 'Options is required')
    .max(20, 'Maximal optis is 20 row data')
}).superRefine(async (data, ctx) => {
  const { id, name, options } = data

  const nameExist = await repository.findByExceptBy(
    MenuMeta,
    {
      field: 'name',
      value: name,
      withDeleted: true,
    },
    {
      field: 'id',
      value: id,
    },
  )

  if (nameExist) {
    ctx.addIssue({
      code: 'custom',
      path: ['name'],
      message: 'Name already exists',
    })
  }

  for (const [index, item] of options.entries()) {
    const nameExist = item.id
      ? await repository.findByExceptBy(
        MenuMetaOption,
        {
          field: 'name',
          value: item.name,
          withDeleted: true,
        },
        {
          field: 'id',
          value: item.id,
        },
      )
      : await repository.findBy(MenuMetaOption, {
        field: 'name',
        value: item.name,
        withDeleted: true,
      })

    if (nameExist) {
      ctx.addIssue({
        code: 'custom',
        path: ['options', index, 'name'],
        message: 'Option name already exists',
      })
    }
  }

  const sequenceIssues = await validateOptionSequences(options, id)

  for (const issue of sequenceIssues) {
    ctx.addIssue({
      code: 'custom',
      path: ['options', issue.index, 'sequence'],
      message: issue.message,
    })
  }
})

export default {
  createMenuMetaSchema,
  updateMenuMetaSchema,
}