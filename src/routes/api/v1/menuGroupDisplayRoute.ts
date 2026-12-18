import express from 'express'

import menuGroupDisplayController from '~/controllers/api/v1/menuGroupDisplayController'

import { validate } from '~/middlewares/validationMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import menuGroupDisplayValidation from '~/validations/v1/menuGroupDisplayValidation'

const app = express()

app.get(
  '/',
  // permissionMiddleware('menugroupdisplay.index'),
  menuGroupDisplayController.show
)

app.post(
  '/save',
  // permissionMiddleware('menugroupdisplay.index'),
  validate(menuGroupDisplayValidation.updateSchema),
  menuGroupDisplayController.update
)

export default app