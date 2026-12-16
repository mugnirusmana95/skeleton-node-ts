import express from 'express'

import menuMetaOptionController from '~/controllers/api/v1/masterMenuMetaOptionController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import defaultPaginationAndDetailValdation from '~/validations/v1/defaultPaginationAndDetailValdation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menumetaoption.index'),
  validate(defaultPaginationAndDetailValdation.listPaginationSchema, 'query'),
  menuMetaOptionController.getList
)

app.delete(
  '/:id',
  // permissionMiddleware('menumetaoption.delete'),
  validate(defaultPaginationAndDetailValdation.detailIdSchema, 'params'),
  menuMetaOptionController.delete
)

export default app