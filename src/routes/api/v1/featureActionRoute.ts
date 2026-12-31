import express from 'express'

import featureActionController from '~/controllers/api/v1/featureActionController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import featureActionValidation from '~/validations/v1/featureActionValidation'

const app = express()

app.get(
  '/',
  permissionMiddleware(['su', 'permission.index']),
  validate(featureActionValidation.listFeatureActionSchema, 'query'),
  featureActionController.getList
)

app.post(
  '/',
  permissionMiddleware(['su', 'permission.create']),
  validate(featureActionValidation.createFeatureActionSchema),
  featureActionController.create
)

app.get(
  '/:id',
  permissionMiddleware(['su', 'permission.view']),
  validate(featureActionValidation.detailFeatureActionSchema, 'params'),
  featureActionController.getDetail
)

app.patch(
  '/:id',
  permissionMiddleware(['su', 'permission.update']),
  validate(featureActionValidation.detailFeatureActionSchema, 'params'),
  validate(featureActionValidation.updateFeatureActionSchema, 'req'),
  featureActionController.update
)

app.delete(
  '/:id',
  permissionMiddleware(['su', 'permission.delete']),
  validate(featureActionValidation.detailFeatureActionSchema, 'params'),
  featureActionController.delete
)

export default app