import express from 'express'

import featureController from '~/controllers/api/v1/featureController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import featureValidation from '~/validations/v1/featureValidation'

const app = express()

app.get(
  '/',
  permissionMiddleware(['su', 'feature.index']),
  validate(featureValidation.listFeatureSchema, 'query'),
  featureController.getList
)

app.post(
  '/',
  permissionMiddleware(['su', 'feature.create']),
  validate(featureValidation.createFeatureSchema),
  featureController.create
)

app.get(
  '/:id',
  permissionMiddleware(['su', 'feature.view']),
  validate(featureValidation.detailFeatureSchema, 'params'),
  featureController.getDetail
)

app.patch(
  '/:id',
  permissionMiddleware(['su', 'feature.update']),
  validate(featureValidation.detailFeatureSchema, 'params'),
  validate(featureValidation.updateFeatureSchema, 'req'),
  featureController.update
)

app.delete(
  '/:id',
  permissionMiddleware(['su', 'feature.delete']),
  validate(featureValidation.detailFeatureSchema, 'params'),
  featureController.delete
)

export default app