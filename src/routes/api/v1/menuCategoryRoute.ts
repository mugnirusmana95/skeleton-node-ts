import express from 'express'
import { upload } from '~/configs/upload'

import menuCategoryController from '~/controllers/api/v1/menuCategoryController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import defaultPaginationAndDetailValdation from '~/validations/v1/defaultPaginationAndDetailValdation'
import menuCategoryValidation from '~/validations/v1/menuCategoryValidation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menucategory.index'),
  validate(defaultPaginationAndDetailValdation.listPaginationSchema, 'query'),
  menuCategoryController.getList
)

app.post(
  '/',
  // permissionMiddleware('menucategory.create'),
  upload.single('image'),
  validate(menuCategoryValidation.createMenuCategorySchema),
  menuCategoryController.create
)

app.get(
  '/:id',
  // permissionMiddleware('menucategory.show'),
  validate(defaultPaginationAndDetailValdation.detailIdSchema, 'params'),
  menuCategoryController.show
)

app.put(
  '/:id',
  // permissionMiddleware('menucategory.update'),
  upload.single('image'),
  validate(defaultPaginationAndDetailValdation.detailIdSchema, 'params'),
  validate(menuCategoryValidation.updateMenuCategorySchema, 'req'),
  menuCategoryController.update
)

app.delete(
  '/:id',
  // permissionMiddleware('menucategory.update'),
  validate(defaultPaginationAndDetailValdation.detailIdSchema, 'params'),
  menuCategoryController.delete
)

export default app