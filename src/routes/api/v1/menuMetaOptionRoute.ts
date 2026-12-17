import express from 'express'

import menuMetaOptionController from '~/controllers/api/v1/menuMetaOptionController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import globalValdation from '~/validations/v1/globalValidation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menumetaoption.index'),
  validate(globalValdation.listPaginationSchema, 'query'),
  menuMetaOptionController.getList
)

app.delete(
  '/:id',
  // permissionMiddleware('menumetaoption.delete'),
  validate(globalValdation.detailIdSchema, 'params'),
  validate(globalValdation.deleteSchema, 'body'),
  menuMetaOptionController.delete
)

export default app