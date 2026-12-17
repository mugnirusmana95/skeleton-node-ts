import express from 'express'

import menuMetaController from '~/controllers/api/v1/menuMetaController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import globalValdation from '~/validations/v1/globalValidation'
import menuMetaValidation from '~/validations/v1/menuMetaValidation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menumeta.index'),
  validate(globalValdation.listPaginationSchema, 'query'),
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
  validate(globalValdation.detailIdSchema, 'params'),
  menuMetaController.show
)

app.put(
  '/:id',
  // permissionMiddleware('menumeta.update'),
  validate(globalValdation.detailIdSchema, 'params'),
  validate(menuMetaValidation.updateMenuMetaSchema, 'req'),
  menuMetaController.update
)

export default app