import { z } from 'zod'

import repository from '~/repositories'
import { MenuMeta } from '~/entities/menuMetaEntity'
import { booleanSchema } from '~/validations/v1/globalValidation'

export type TUpdateMenuMetaOptionBody = z.infer<typeof updateMenuMetaOptionSchema>

const updateMenuMetaOptionSchema = z.object({
  id: z.uuid('ID must be an UUID'),
  menuMetaId: z.uuid('Menu meta must be an UUID'),
  name: z.string('Name must be a string').min(1, 'Name is required'),
  additionalPrice: z
    .number('Additional price must be a number')
    .refine((value) => !Number.isNaN(value), 'Additional price is required'),
  isActive: booleanSchema(),
}).superRefine(async (data, ctx) => {
  const { menuMetaId } = data
  if (menuMetaId) {
    const checkMenuMeta = repository.findBy(MenuMeta, { field: 'id', value: menuMetaId })
    if (!checkMenuMeta) {
      ctx.addIssue({
        code: 'custom',
        path: ['menuMetaId'],
        message: `Menu meta not found`
      })
    }
  }
})

export default {
  updateMenuMetaOptionSchema,
}