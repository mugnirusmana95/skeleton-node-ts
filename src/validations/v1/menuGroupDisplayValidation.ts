import { z } from 'zod'
import moment from 'moment'

import repository from '~/repositories'
import { MenuGroupDisplay } from '~/entities/menuGroupDisplayEntity'
import { MenuGroup } from '~/entities/menuGroupEntity'

export type TUpdateMenuGroupDisplayBody = z.infer<typeof updateSchema>

const itemSchema = z.object({
  id: z.uuid('ID must be a UUID').nullish(),
  menuGroupId: z.uuid('Menu group must be a UUID'),
  sequence: z.number('Sequence must be a number')
    .int('Sequence must be an integer')
    .min(1, 'Sequence must be at least 1'),
  startDate: z.date('Start date must be a valid date').nullish(),
  endDate: z.date('End date must be a valid date').nullish(),
}).superRefine(({ startDate, endDate }, ctx) => {
  if (startDate && !endDate) {
    ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'End date is required if start date is filled' })
  } else if (!startDate && endDate) {
    ctx.addIssue({ code: 'custom', path: ['startDate'], message: 'Start date is required if end date is filled' })
  } else if (startDate && endDate && moment(startDate).isAfter(endDate)) {
    ctx.addIssue({ code: 'custom', path: ['startDate'], message: 'Start date must be lower than or equal to end date' })
    ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'End date must be greater than or equal to start date' })
  }
})

const updateSchema = z.object({
  items: z.array(itemSchema),
}).superRefine(async ({ items }, ctx) => {
  // 1. Duplikat di dalam payload
  const checkDuplicate = (field: 'id' | 'menuGroupId' | 'sequence', message: string) => {
    const seen = new Set<unknown>()
    items.forEach((item, index) => {
      const value = item[field]
      if (value == null) return
      if (seen.has(value)) {
        ctx.addIssue({ code: 'custom', path: ['items', index, field], message })
      }
      seen.add(value)
    })
  }

  checkDuplicate('id', 'Duplicate id in payload')
  checkDuplicate('menuGroupId', 'Menu group is used more than once')
  checkDuplicate('sequence', 'Sequence is used more than once')

  const ids = items.map((i) => i.id).filter((v): v is string => !!v)
  if (ids.length) {
    const found = await repository.get(MenuGroupDisplay, {
      where: {
        // condition: 'menuGroupDisplay.id = ANY(:ids::uuid[])',
        condition: 'menuGroupDisplay.id IN (:...ids)',
        value: { ids },
      },
      withSelect: ['menuGroupDisplay.id'],
    })

    const foundIds = new Set(found.map((f) => f.id))

    items.forEach((item, index) => {
      if (item.id && !foundIds.has(item.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['items', index, 'id'],
          message: `Menu group display with id=${item.id} not found`,
        })
      }
    })
  }

  const groupIds = [...new Set(items.map((i) => i.menuGroupId))]
  if (groupIds.length) {
    const found = await repository.get(MenuGroup, {
      where: {
        // condition: 'menuGroup.id = ANY(:ids::uuid[])',
        condition: 'menuGroup.id IN (:...groupIds)',
        value: { groupIds },
      },
      withSelect: ['menuGroup.id'],
    })

    const foundIds = new Set(found.map((f) => f.id))

    items.forEach((item, index) => {
      if (!foundIds.has(item.menuGroupId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['items', index, 'menuGroupId'],
          message: 'Menu group not found',
        })
      }
    })
  }
})

export default {
  updateSchema
}