import express from 'express'

import fileController from '~/controllers/api/v1/fileController'

import { authMiddleware } from '~/middlewares/authMiddleware'
import { validate } from '~/middlewares/validationMiddleware'

import fileValidation from '~/validations/v1/fileValidation'
import globalValidation from '~/validations/v1/globalValidation'

const app = express()

app.get(
  '/',
  // authMiddleware,
  validate(fileValidation.listFileSchema, 'query'),
  fileController.getList
)

app.get(
  '/:id',
  validate(fileValidation.detailFileSchema, 'params'),
  fileController.getDetail
)

app.put(
  '/:id',
  validate(fileValidation.detailFileSchema, 'params'),
  validate(fileValidation.activationFileSchema, 'req'),
  fileController.update
)

app.delete(
  '/:id',
  validate(fileValidation.detailFileSchema, 'params'),
  validate(globalValidation.deleteSchema, 'body'),
  fileController.delete
)

app.get(
  '/url/:id',
  validate(fileValidation.detailFileSchema, 'params'),
  fileController.getUrl
)

export default app