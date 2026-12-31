import express from 'express'

import rolePermissionController from '~/controllers/api/v1/rolePermissionController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import rolePermissionValidation from '~/validations/v1/rolePermissionValidation'

const app = express()

app.get(
  '/:roleId',
  permissionMiddleware(['su', 'rolepermission.index']),
  validate(rolePermissionValidation.detailRolePermissionSchema, 'params'),
  rolePermissionController.getList
)

app.patch(
  '/:roleId',
  permissionMiddleware(['su', 'rolepermission.view']),
  validate(rolePermissionValidation.detailRolePermissionSchema, 'params'),
  validate(rolePermissionValidation.updateRolePermissionSchema, 'body'),
  rolePermissionController.update
)

export default app