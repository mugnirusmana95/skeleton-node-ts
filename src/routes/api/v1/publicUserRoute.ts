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
  '/masters/phone-codes',
  validate(globalValidate.listPaginationSchema),
  publicUserController.masterPhoneCodes
)

export default app