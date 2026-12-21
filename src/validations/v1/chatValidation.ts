import { z } from 'zod'

const roomIdParamSchema = z.object({
  roomId: z.uuid('Room id must be a valid UUID'),
})

const orderIdParamSchema = z.object({
  orderId: z.uuid('Order id must be a valid UUID'),
})

const listMessagesQuerySchema = z.object({
  before: z.iso
    .datetime('Before must be a valid ISO datetime')
    .optional(),
})

const sendMessageBodySchema = z.object({
  clientMessageId: z
    .string('clientMessageId is required')
    .min(1, 'clientMessageId is required')
    .max(64, 'clientMessageId maximum 64 characters'),
  body: z
    .string('Message body is required')
    .trim()
    .min(1, 'Message body is required')
    .max(2000, 'Message body maximum 2000 characters'),
})

export default {
  roomIdParamSchema,
  orderIdParamSchema,
  listMessagesQuerySchema,
  sendMessageBodySchema,
}
