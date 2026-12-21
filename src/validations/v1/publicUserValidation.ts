import { z } from 'zod'

import repository from '~/repositories'
import { Table } from '~/entities/tableEntity'
import { EServingTypeOrderItem } from '~/entities/orderItemEntity'
import { Menu } from '~/entities/menuEntity'
import { MenuMeta } from '~/entities/menuMetaEntity'
import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'

const allowedTextServingTypeOrderItem = Object.keys(EServingTypeOrderItem)
  .filter((key) => isNaN(Number(key)))
  .map((key) => `${EServingTypeOrderItem[key as keyof typeof EServingTypeOrderItem]} = ${key}`)
  .join(', ')

export type TSignInBody = z.infer<typeof signInSchema>
export type TAddToCartBody = z.infer<typeof addToCard>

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

const addToCard = z.object({
  tableId: z.uuid('Table must be an UUID'),
  orderItem: z.object({
    menuId: z.uuid('Menu must be an UUID'),
    servingType: z.enum(EServingTypeOrderItem, `Serving type allowed value: ${allowedTextServingTypeOrderItem}`),
    qty: z.number('QTY must be a number').min(1, 'QTY is required'),
    note: z.string().nullable().optional(),
    menuMetas: z.array(
      z.object({
        menuMetaId: z.uuid("Menu meta must be an UUID"),
        menuMetaOptionId: z.uuid("Menu Meta Option mus be an UUID")
      })
    )
  })
})
  .superRefine(async (data, ctx) => {
    const { tableId, orderItem } = data
    const { menuId, menuMetas } = orderItem
    const checkTable = await repository.findBy(Table, {
      field: 'id',
      value: tableId
    })
    if (!checkTable || !checkTable.isActive) {
      ctx.addIssue({
        code: 'custom',
        path: ['tableId'],
        message: 'Table does not exist or unvaliable right now',
      })
    }

    const checkMenu = await repository.findBy(menuId, {
      field: 'id',
      value: menuId
    })
    if (!checkMenu || !checkMenu.isActive) {
      ctx.addIssue({
        code: 'custom',
        path: ['orderItem', 'menuId'],
        message: 'Menu does not exist or unvaliable right now',
      })
    }

    for (const [index, item] of menuMetas.entries()) {
      const checkMenuMeta = await repository.findBy(MenuMeta, {
        field: 'id',
        value: item.menuMetaId
      })
      if (!checkMenuMeta || !checkMenuMeta.isActive) {
        ctx.addIssue({
          code: 'custom',
          path: ['orderItem', 'menuMetas', index, 'menuId'],
          message: 'Menu Meta does not exist or unvaliable right now',
        })
      }

      const checkMenuMetaOption = await repository.findBy(MenuMetaOption, {
        field: 'id',
        value: item.menuMetaId
      })
      if (!checkMenuMetaOption || !checkMenuMetaOption.isActive) {
        ctx.addIssue({
          code: 'custom',
          path: ['orderItem', 'menuMetas', index, 'menuId'],
          message: 'Menu Meta Option does not exist or unvaliable right now',
        })
      }
    }
  })

export default {
  signInSchema,
  addToCard,
}