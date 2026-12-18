import { z } from 'zod'

import { imageFile } from '~/validations/v1/fileValidation'

import repository from '~/repositories'
import { Menu } from '~/entities/menuEntity'
import { MenuGroupItem } from '~/entities/menuGroupItemEntity'
import { ELayoutMenuGroup } from '~/entities/menuGroupEntity'

const ALLOWED_LAYOUT = Object.values(ELayoutMenuGroup).filter(
  (value): value is ELayoutMenuGroup => typeof value === 'number'
)

export type TCreateMenuGroupBody = z.infer<typeof createSchema>
export type TUpdateMenuGroupBody = z.infer<typeof updateSchema>

const createSchema = z.object({
  title: z
    .string('Title must be a string')
    .optional()
    .nullable(),

  subtitle: z
    .string('Title must be a string')
    .optional()
    .nullable(),

  image: imageFile
    .optional()
    .nullable(),

  layout: z
    .number('Note must be a number')
    .min(1, 'Layout is required'),

  note: z
    .string('Note must be a string')
    .optional()
    .nullable(),

  customStyle: z.object({
    base: z.object({
      backgroundColor: z.string('Background color must be a string').min(1, 'Background color is required')
    }).optional().nullable(),

    border: z.object({
      width: z.string('Border width must be a string').optional().nullable(),
      color: z.string('Border color must be a string').optional().nullable(),
      style: z.string('Border style must be a string').optional().nullable(),
    }).optional().nullable(),

    title: z.object({
      color: z.string('Title color must be a string').optional().nullable(),
      size: z.string('Title size must be a string').optional().nullable(),
      decoration: z.string('Title decoration width must be a string').optional().nullable(),
      weight: z.string('Title weight order width must be a string').optional().nullable(),
    }),

    subtitle: z.object({
      color: z.string('Subtitle color must be a string').optional().nullable(),
      size: z.string('Subtitle size must be a string').optional().nullable(),
      decoration: z.string('Subtitle decoration width must be a string').optional().nullable(),
      weight: z.string('Subtitle weight order width must be a string').optional().nullable(),
    })
  })
    .optional().nullable(),

  items: z.array(
    z.object({
      menuId: z.uuid('Menu must be an UUID'),
    })
  )
}).superRefine(async (data, ctx) => {
  const { layout, items } = data

  if (!ALLOWED_LAYOUT.includes(layout as ELayoutMenuGroup)) {
    ctx.addIssue({
      code: 'custom',
      path: ['layout'],
      message: `Layout must be one of: ${ALLOWED_LAYOUT.join(', ')}`
    })
  }

  for (const [index, item] of items.entries()) {
    const menu = await repository.find(Menu, {
      where: {
        condition: 'menu.id = :id AND menu.isActive = :isActive',
        value: { id: item.menuId, isActive: true }
      },
    })

    if (!menu) {
      ctx.addIssue({
        code: 'custom',
        path: ['limit', index, 'menuId'],
        message: `Menu not found or menu is not active`,
      })
    }
  }
})

const updateSchema = z.object({
  id: z.uuid('ID must be an UUID'),

  title: z
    .string('Title must be a string')
    .optional()
    .nullable(),

  subtitle: z
    .string('Title must be a string')
    .optional()
    .nullable(),

  image: imageFile
    .optional()
    .nullable(),

  layout: z
    .number('Note must be a number')
    .min(1, 'Layout is required'),

  note: z
    .string('Note must be a string')
    .optional()
    .nullable(),

  customStyle: z.object({
    base: z.object({
      backgroundColor: z.string('Background color must be a string').min(1, 'Background color is required')
    }).optional().nullable(),

    border: z.object({
      width: z.string('Border width must be a string').optional().nullable(),
      color: z.string('Border color must be a string').optional().nullable(),
      style: z.string('Border style must be a string').optional().nullable(),
    }).optional().nullable(),

    title: z.object({
      color: z.string('Title color must be a string').optional().nullable(),
      size: z.string('Title size must be a string').optional().nullable(),
      decoration: z.string('Title decoration width must be a string').optional().nullable(),
      weight: z.string('Title weight order width must be a string').optional().nullable(),
    }),

    subtitle: z.object({
      color: z.string('Subtitle color must be a string').optional().nullable(),
      size: z.string('Subtitle size must be a string').optional().nullable(),
      decoration: z.string('Subtitle decoration width must be a string').optional().nullable(),
      weight: z.string('Subtitle weight order width must be a string').optional().nullable(),
    })
  })
    .optional().nullable(),

  items: z.array(
    z.object({
      id: z.uuid('ID must be an UUID').optional().nullable(),

      menuId: z.uuid('Menu must be an UUID'),
    })
  )
}).superRefine(async (data, ctx) => {
  const { layout, items } = data

  if (!ALLOWED_LAYOUT.includes(layout as ELayoutMenuGroup)) {
    ctx.addIssue({
      code: 'custom',
      path: ['layout'],
      message: `Layout must be one of: ${ALLOWED_LAYOUT.join(', ')}`
    })
  }

  for (const [index, item] of items.entries()) {
    if (item.id) {
      const menuGroupItem = await repository.findBy(MenuGroupItem, {
        field: 'id',
        value: item.id
      })

      if (!menuGroupItem) {
        ctx.addIssue({
          code: 'custom',
          path: ['limit', index, 'id'],
          message: `ID ${item.id} not found on menu group items`,
        })
      }
    }

    const menu = await repository.find(Menu, {
      where: {
        condition: 'menu.id = :id AND menu.isActive = :isActive',
        value: { id: item.menuId, isActive: true }
      },
    })

    if (!menu) {
      ctx.addIssue({
        code: 'custom',
        path: ['limit', index, 'menuId'],
        message: `Menu not found or menu is not active`,
      })
    }
  }
})

export default {
  createSchema,
  updateSchema
}