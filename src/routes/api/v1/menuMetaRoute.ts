import express from 'express'

import menuMetaController from '~/controllers/api/v1/masterMenuMetaController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import defaultPaginationAndDetailValdation from '~/validations/v1/defaultPaginationAndDetailValdation'
import menuMetaValidation from '~/validations/v1/menuMetaValidation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menumeta.index'),
  validate(defaultPaginationAndDetailValdation.listPaginationSchema, 'query'),
  menuMetaController.getList
)

app.post(
  '/',
  // permissionMiddleware('menumeta.create'),
  validate(menuMetaValidation.createMenuMetaSchema),
  menuMetaController.create
)

app.get(
  '/:id',
  // permissionMiddleware('menumeta.show'),
  validate(defaultPaginationAndDetailValdation.detailIdSchema, 'params'),
  menuMetaController.show
)

app.put(
  '/:id',
  // permissionMiddleware('menumeta.update'),
  validate(defaultPaginationAndDetailValdation.detailIdSchema, 'params'),
  validate(menuMetaValidation.updateMenuMetaSchema, 'req'),
  menuMetaController.update
)

export default app