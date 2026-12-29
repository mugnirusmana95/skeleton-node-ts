import { z } from 'zod'
import { booleanSchema } from '~/validations/v1/globalValidation'
import repository from '~/repositories'
import { Menu } from '~/entities/menuEntity'
import { MenuMeta } from '~/entities/menuMetaEntity'
import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'
import { MenuConfiguration, EInputTypeMenuConfiguration } from '~/entities/menuConfigurationEntity'

const ALLOWED_INPUT_TYPE = Object.values(EInputTypeMenuConfiguration).filter(
  (value): value is EInputTypeMenuConfiguration => typeof value === 'number'
)

export type TUpdateMenuConfigurationBody = z.infer<typeof updateSchema>

const validateConfiguraionSequences = async (
  configurations: {
    id?: string | null
    sequence: number
  }[],
  menuId?: string | null
) => {
  const issues: {
    index: number
    message: string
  }[] = []

  const sequenceMap = new Map<number, number[]>()

  for (const [index, item] of configurations.entries()) {
    const indexes = sequenceMap.get(item.sequence) ?? []
    indexes.push(index)
    sequenceMap.set(item.sequence, indexes)
  }

  for (const [sequence, indexes] of sequenceMap) {
    if (indexes.length > 1) {
      indexes.forEach((index) => {
        issues.push({
          index,
          message: 'Sequence already exists',
        })
      })

      continue
    }
  }

  if (!menuId) {
    return issues
  }

  const incomingConfigurationIds = new Set(
    configurations.flatMap((item) => item.id ? [item.id] : [])
  )

  const existingConfigurations = await repository.get(MenuConfiguration, {
    where: {
      condition: `
          menuConfiguration.menuId = :menuId
        `,
      value: {
        menuId,
      },
    },
    withDeleted: true,
  })

  const remainingConfigurations = existingConfigurations.filter(
    (item) => !incomingConfigurationIds.has(item.id)
  )

  for (const [index, item] of configurations.entries()) {
    const sequenceExist = remainingConfigurations.some(
      (existing) => existing.sequence === item.sequence
    )

    if (sequenceExist) {
      issues.push({
        index,
        message: 'Sequence already exists',
      })
    }
  }

  return issues
}

const detailSchema = z.object({
  menuId: z.uuid('Id must be a valid UUID'),
})

const updateSchema = z.object({
  menuId: z.uuid('ID must be an UUID'),

  isActive: booleanSchema(),

  configurations: z.array(
    z.object({
      id: z.uuid('ID must be an UUID').optional().nullable(),

      menuMetaId: z
        .string('Menu meta must be an UUID')
        .min(1, 'Slug is required'),

      sequence: z
        .number('Sequence must be a number')
        .int('Sequence must be an integer')
        .min(1, 'Sequence is required'),

      inputType: z
        .number('Input type must be a number')
        .int('Input type must be an integer'),

      minSelect: z
        .number('Min select must be a number')
        .int('Min select must be an integer'),

      maxSelect: z
        .number('Max select must be a number')
        .int('Max select must be an integer'),

      description: z.string().optional().nullable()
    })
  ).min(1, 'Menu required minimum 1 meta')
}).superRefine(async (data, ctx) => {
  const { menuId, configurations } = data

  const checkMenu = await repository.find(Menu, {
    where: {
      condition: 'menu.id = :id AND menu.isActive = :isActive',
      value: { id: menuId, isActive: true }
    }
  })

  if (!checkMenu) {
    ctx.addIssue({
      code: 'custom',
      path: ['menuId'],
      message: 'Menu does not exist or menu is inactive'
    })
  }

  for (const [index, item] of configurations.entries()) {
    const { menuMetaId, inputType, minSelect, maxSelect } = item

    const menuMeta = await repository.find(MenuMeta, {
      where: {
        condition: 'menuMeta.id = :menuMetaId AND menuMeta.isActive = :isActive',
        value: {
          menuMetaId,
          isActive: true
        }
      }
    })

    if (!menuMeta) {
      ctx.addIssue({
        code: 'custom',
        path: ['configurations', index, 'menuMetaId'],
        message: 'Menu meta does not exist or menu meta is inactive'
      })

      continue
    }

    if (!ALLOWED_INPUT_TYPE.includes(inputType as EInputTypeMenuConfiguration)) {
      ctx.addIssue({
        code: 'custom',
        path: ['configurations', index, 'inputType'],
        message: `Input type must be one of: ${ALLOWED_INPUT_TYPE.join(', ')}`
      })

      continue
    }

    if (minSelect > maxSelect) {
      ctx.addIssue({
        code: 'custom',
        path: ['configurations', index, 'minSelect'],
        message: 'Min select must be lower than or equal to max select'
      })

      ctx.addIssue({
        code: 'custom',
        path: ['configurations', index, 'maxSelect'],
        message: 'Max select must be greater than or equal to min select'
      })
    }

    if (inputType === EInputTypeMenuConfiguration.SINGLE) {
      if (minSelect > 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['configurations', index, 'minSelect'],
          message: 'For single input, minSelect must be between 0 and 1'
        })
      }

      if (maxSelect > 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['configurations', index, 'maxSelect'],
          message: 'For single input, maxSelect must be lower than or equal to 1'
        })
      }
    }

    if (inputType === EInputTypeMenuConfiguration.MULTIPLE) {
      const totalMetaOption = await repository.countBy(MenuMetaOption, {
        field: 'menuMetaId',
        value: menuMetaId
      })

      if (totalMetaOption < 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['configurations', index, 'menuMetaId'],
          message: 'Menu meta does not have any options'
        })

        continue
      }

      if (maxSelect > totalMetaOption) {
        ctx.addIssue({
          code: 'custom',
          path: ['configurations', index, 'maxSelect'],
          message: `For multiple input, maxSelect must be lower than or equal to total options (${totalMetaOption})`
        })
      }
    }
  }

  const sequenceIssues = await validateConfiguraionSequences(configurations, menuId)

  for (const issue of sequenceIssues) {
    ctx.addIssue({
      code: 'custom',
      path: ['configurations', issue.index, 'sequence'],
      message: issue.message,
    })
  }
})

export default {
  detailSchema,
  updateSchema
}