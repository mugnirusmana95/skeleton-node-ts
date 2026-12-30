import express from 'express'

import menuConfigurationController from '~/controllers/api/v1/menuConfigurationController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import globalValidation from '~/validations/v1/globalValidation'
import menuConfigurationValidation from '~/validations/v1/menuConfigurationValidation'

const app = express()

app.get(
  '/',
  permissionMiddleware('menuconfiguration.index'),
  validate(globalValidation.listPaginationSchema, 'query'),
  menuConfigurationController.getList
)

app.get(
  '/:menuId',
  permissionMiddleware('menuconfiguration.show'),
  validate(menuConfigurationValidation.detailSchema, 'params'),
  menuConfigurationController.show
)

app.patch(
  '/:menuId',
  permissionMiddleware('menuconfiguration.update'),
  validate(menuConfigurationValidation.detailSchema, 'params'),
  validate(menuConfigurationValidation.updateSchema, 'req'),
  menuConfigurationController.update
)

export default app