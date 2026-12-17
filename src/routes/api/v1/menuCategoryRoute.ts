import express from 'express'
import { upload } from '~/configs/upload'

import menuCategoryController from '~/controllers/api/v1/menuCategoryController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import globalValidation from '~/validations/v1/globalValidation'
import menuCategoryValidation from '~/validations/v1/menuCategoryValidation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menucategory.index'),
  validate(globalValidation.listPaginationSchema, 'query'),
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
  validate(globalValidation.detailIdSchema, 'params'),
  menuCategoryController.show
)

app.put(
  '/:id',
  // permissionMiddleware('menucategory.update'),
  upload.single('image'),
  validate(globalValidation.detailIdSchema, 'params'),
  validate(menuCategoryValidation.updateMenuCategorySchema, 'req'),
  menuCategoryController.update
)

app.delete(
  '/:id',
  // permissionMiddleware('menucategory.update'),
  validate(globalValidation.detailIdSchema, 'params'),
  validate(globalValidation.deleteSchema, 'body'),
  menuCategoryController.delete
)

export default app