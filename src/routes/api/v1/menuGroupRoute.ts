import express from 'express'
import { upload } from '~/configs/upload'

import menuGroupController from '~/controllers/api/v1/menuGroupController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import globalValidation from '~/validations/v1/globalValidation'
import menuGroupValidation from '~/validations/v1/menuGroupValidation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menugroup.index'),
  validate(globalValidation.listPaginationSchema, 'query'),
  menuGroupController.getList
)

app.post(
  '/',
  // permissionMiddleware('menugroup.create'),
  upload.single('image'),
  validate(menuGroupValidation.createSchema, 'body'),
  menuGroupController.create
)

app.get(
  '/:id',
  // permissionMiddleware('menugroup.show'),
  validate(globalValidation.detailIdSchema, 'params'),
  menuGroupController.show
)

app.put(
  '/:id',
  // permissionMiddleware('menugroup.update'),
  upload.single('image'),
  validate(globalValidation.detailIdSchema, 'params'),
  validate(menuGroupValidation.updateSchema, 'req'),
  menuGroupController.update
)

app.delete(
  '/:id',
  // permissionMiddleware('menugroup.delete'),
  validate(globalValidation.detailIdSchema, 'params'),
  validate(globalValidation.deleteSchema),
  menuGroupController.delete
)

export default app