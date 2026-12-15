import { z } from 'zod'

import repository from '~/repositories'
import { Table } from '~/entities/tableEntity'

export type TSignInBody = z.infer<typeof signInSchema>

const signInSchema = z.object({
  table: z.string('Table is required').min(1, "Table is required"),

  title: z.string('Title is reuqired').min(1, "Title is required"),

  name: z
    .string('Name is required')
    .min(2, 'Name is required')
    .max(100, 'Name maximum 50 characters'),

  phone: z.object({
    phoneCode: z
      .string('Phone code is required')
      .min(2, 'Phone code is required')
      .max(100, 'Phone code maximum 50 characters'),

    phoneNumber: z
      .string('Phone number is required')
      .min(2, 'Phone number is required')
      .max(100, 'Phone number maximum 50 characters')
  })
}).superRefine(async (data, ctx) => {
  const { table, phone } = data
  const { phoneCode, phoneNumber } = phone

  if (table) {
    const tableData = await repository.findBy(Table, {
      field: 'name',
      value: table
    })

    if (!tableData) {
      ctx.addIssue({
        code: 'custom',
        path: ['table'],
        message: 'Table does not exist',
      })
    }
  }

  if (phoneCode && !phoneNumber) {
    ctx.addIssue({
      code: 'custom',
      path: ['phoneNumber'],
      message: 'Phone number is required if phone code is filled',
    })
  } else if (!phoneCode && phoneNumber) {
    ctx.addIssue({
      code: 'custom',
      path: ['phoneCode'],
      message: 'Phone code is required if phone number is filled',
    })
  }
})

export default {
  signInSchema,
}