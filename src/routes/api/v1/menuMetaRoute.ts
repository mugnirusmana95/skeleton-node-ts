import express from 'express'

import menuMetaController from '~/controllers/api/v1/masterMenuMetaController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import defaultPaginationAndDetailValdation from '~/validations/v1/defaultPaginationAndDetailValdation'
import menuMetaValidation from '~/validations/v1/menuMetaValidation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menu-meta.index'),
  validate(defaultPaginationAndDetailValdation.listPaginationSchema, 'query'),
  menuMetaController.getList
)

app.post(
  '/',
  // permissionMiddleware('menu-meta.create'),
  validate(menuMetaValidation.createMenuMetaSchema),
  menuMetaController.create
)

app.get(
  '/:id',
  // permissionMiddleware('menu-meta.show'),
  validate(defaultPaginationAndDetailValdation.detailIdSchema, 'params'),
  menuMetaController.show
)

app.put(
  '/:id',
  // permissionMiddleware('menu-meta.update'),
  validate(defaultPaginationAndDetailValdation.detailIdSchema, 'params'),
  validate(menuMetaValidation.updateMenuMetaSchema, 'req'),
  menuMetaController.update
)

export default app