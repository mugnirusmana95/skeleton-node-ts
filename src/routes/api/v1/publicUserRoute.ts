import express from 'express'

import publicUserController from '~/controllers/api/v1/publicUserController'

import { validate } from '~/middlewares/validationMiddleware'
import { publicUserAuthMiddleware } from '~/middlewares/publicUserAuthMiddleware'

import globalValidate from '~/validations/v1/globalValidation'
import publicUserValidate from '~/validations/v1/publicUserValidation'

const app = express()

app.post(
  '/sign-in',
  validate(publicUserValidate.signInSchema),
  publicUserController.signIn
)

app.post(
  '/sign-out',
  publicUserAuthMiddleware,
  publicUserController.signOut
)

app.get(
  '/profile',
  publicUserAuthMiddleware,
  publicUserController.profile
)

app.post(
  '/add-to-carts',
  publicUserAuthMiddleware,
  publicUserController.addToCart
)

app.post(
  '/menus',
  publicUserAuthMiddleware,
  validate(globalValidate.listPaginationSchema),
  publicUserController.menu
)

app.post(
  '/menu-group-displays',
  publicUserAuthMiddleware,
  validate(globalValidate.listPaginationSchema),
  publicUserController.menuGroupDisplay
)

app.post(
  '/masters/tables',
  validate(globalValidate.listPaginationSchema),
  publicUserController.masterTables
)

app.post(
  '/masters/phone-codes',
  validate(globalValidate.listPaginationSchema),
  publicUserController.masterPhoneCodes
)

app.post(
  '/masters/menu-categories',
  validate(globalValidate.listPaginationSchema),
  publicUserController.masterMenuCategory
)

export default app