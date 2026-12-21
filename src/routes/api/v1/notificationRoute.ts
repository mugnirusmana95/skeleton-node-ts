import express from 'express'

import notificationController from '~/controllers/api/v1/notificationController'
import { validate } from '~/middlewares/validationMiddleware'
import notificationValidation from '~/validations/v1/notificationValidation'

const app = express()

app.get(
  '/',
  validate(notificationValidation.listSchema, 'query'),
  notificationController.list,
)

app.get('/unread-count', notificationController.unreadCount)

app.patch('/read-all', notificationController.markAllAsRead)

app.patch(
  '/:id/read',
  validate(notificationValidation.detailIdSchema, 'params'),
  notificationController.markAsRead,
)

export default app
