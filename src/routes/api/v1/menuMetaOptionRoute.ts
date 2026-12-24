import express from 'express'

import menuMetaOptionController from '~/controllers/api/v1/menuMetaOptionController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import globalValidation from '~/validations/v1/globalValidation'
import menuMetaOptionValidation from '~/validations/v1/menuMetaOptionValidation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menumetaoption.index'),
  validate(globalValidation.listPaginationSchema, 'query'),
  menuMetaOptionController.getList
)

app.get(
  '/;id',
  // permissionMiddleware('menumetaoption.index'),
  validate(globalValidation.detailIdSchema, 'params'),
  menuMetaOptionController.detail
)

app.put(
  '/;id',
  // permissionMiddleware('menumetaoption.index'),
  validate(globalValidation.detailIdSchema, 'params'),
  validate(menuMetaOptionValidation.updateMenuMetaOptionSchema, 'req'),
  menuMetaOptionController.getList
)

app.delete(
  '/:id',
  // permissionMiddleware('menumetaoption.delete'),
  validate(globalValidation.detailIdSchema, 'params'),
  validate(globalValidation.deleteSchema),
  menuMetaOptionController.delete
)

export default app