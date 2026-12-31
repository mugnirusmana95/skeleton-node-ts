import { z } from 'zod'

import repository from '~/repositories'
import { Table } from '~/entities/tableEntity'
import { booleanSchema } from '~/validations/v1/globalValidation'

export type TCreateTableBody = z.infer<typeof createTableSchema>
export type TUpdateTableBody = z.infer<typeof updateTableSchema>

const createTableSchema = z.object({
  name: z
    .string('Name is required')
    .min(1, 'Name minimum 1'),

  seat: z.number('Seat must be a number').optional().nullable(),

  isActive: booleanSchema(),

  description: z.string().optional().nullable(),
}).superRefine(async (data, ctx) => {
  const { name } = data

  const nameExist = await repository.findBy(Table, {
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
})

const updateTableSchema = z.object({
  id: z.uuid('ID must be an UUID'),

  name: z
    .string('Name is required')
    .min(1, 'Name minimum 1'),

  seat: z.number('Seat must be a number').optional().nullable(),

  isActive: booleanSchema(),

  description: z.string().optional().nullable(),
}).superRefine(async (data, ctx) => {
  const { name } = data

  const nameExist = await repository.findBy(Table, {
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
})

export default {
  createTableSchema,
  updateTableSchema,
}