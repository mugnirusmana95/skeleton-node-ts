import { z } from 'zod'

const listSchema = z.object({
  before: z.iso
    .datetime('Before must be a valid ISO datetime')
    .optional(),
})

const detailIdSchema = z.object({
  id: z.uuid('Notification id must be a valid UUID'),
})

export default {
  listSchema,
  detailIdSchema,
}
