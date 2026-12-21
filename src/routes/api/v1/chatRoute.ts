import express from 'express'

import chatController from '~/controllers/api/v1/chatController'
import { validate } from '~/middlewares/validationMiddleware'
import chatValidation from '~/validations/v1/chatValidation'

const app = express()

app.get('/rooms', chatController.listRooms)

app.get(
  '/orders/:orderId/room',
  validate(chatValidation.orderIdParamSchema, 'params'),
  chatController.getRoomByOrder,
)

app.post(
  '/rooms/:roomId/join',
  validate(chatValidation.roomIdParamSchema, 'params'),
  chatController.joinRoom,
)

app.get(
  '/rooms/:roomId/members',
  validate(chatValidation.roomIdParamSchema, 'params'),
  chatController.listMembers,
)

app.get(
  '/rooms/:roomId/messages',
  validate(chatValidation.roomIdParamSchema, 'params'),
  validate(chatValidation.listMessagesQuerySchema, 'query'),
  chatController.listMessages,
)

app.post(
  '/rooms/:roomId/messages',
  validate(chatValidation.roomIdParamSchema, 'params'),
  validate(chatValidation.sendMessageBodySchema),
  chatController.sendMessage,
)

export default app
