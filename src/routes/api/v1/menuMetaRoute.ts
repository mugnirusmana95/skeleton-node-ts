import express from 'express'

import menuMetaController from '~/controllers/api/v1/menuMetaController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import globalValidation from '~/validations/v1/globalValidation'
import menuMetaValidation from '~/validations/v1/menuMetaValidation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menumeta.index'),
  validate(globalValidation.listPaginationSchema, 'query'),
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
  validate(globalValidation.detailIdSchema, 'params'),
  menuMetaController.show
)

app.put(
  '/:id',
  // permissionMiddleware('menumeta.update'),
  validate(globalValidation.detailIdSchema, 'params'),
  validate(menuMetaValidation.updateMenuMetaSchema, 'req'),
  menuMetaController.update
)

export default app