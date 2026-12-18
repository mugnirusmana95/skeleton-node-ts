import express from 'express'

import menuCategoryController from '~/controllers/api/v1/menuCategoryController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import globalValidation from '~/validations/v1/globalValidation'
import menuCategoryValidation from '~/validations/v1/menuCategoryValidation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menuconfiguration.index'),
  validate(globalValidation.listPaginationSchema, 'query'),
  menuCategoryController.getList
)

app.get(
  '/:menuId',
  // permissionMiddleware('menuconfiguration.show'),
  validate(globalValidation.detailIdSchema, 'params'),
  menuCategoryController.show
)

app.put(
  '/:menuId',
  // permissionMiddleware('menuconfiguration.update'),
  validate(globalValidation.detailIdSchema, 'params'),
  menuCategoryController.update
)

export default app