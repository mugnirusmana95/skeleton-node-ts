import express from 'express'
import { upload } from '~/configs/upload'

import menuController from '~/controllers/api/v1/menuController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import globalValidation from '~/validations/v1/globalValidation'
import menuValidation from '~/validations/v1/menuValidation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menu.index'),
  validate(globalValidation.listPaginationSchema, 'query'),
  menuController.getList
)

app.post(
  '/',
  // permissionMiddleware('menu.create'),
  upload.single('image'),
  validate(menuValidation.createSchema),
  menuController.create
)

app.get(
  '/:id',
  // permissionMiddleware('menu.show'),
  validate(globalValidation.detailIdSchema, 'params'),
  menuController.show
)

app.put(
  '/:id',
  // permissionMiddleware('menu.update'),
  upload.single('image'),
  validate(globalValidation.detailIdSchema, 'params'),
  validate(menuValidation.updateSchema, 'req'),
  menuController.update
)

app.delete(
  '/:id',
  // permissionMiddleware('menu.delete'),
  validate(globalValidation.detailIdSchema, 'params'),
  validate(globalValidation.deleteSchema, 'query'),
  menuController.delete
)

export default app