import express from 'express'

import tableController from '~/controllers/api/v1/tableController'

import { permissionMiddleware } from '~/middlewares/permissionMiddleware'
import { validate } from '~/middlewares/validationMiddleware'

import tableValidation from '~/validations/v1/tableValidation'
import globalValidation from '~/validations/v1/globalValidation'

const app = express()

app.get('/',
  permissionMiddleware('table.index'),
  validate(globalValidation.listPaginationSchema, 'query'),
  tableController.getList
)

app.post('/',
  permissionMiddleware('table.create'),
  validate(tableValidation.createTableSchema),
  tableController.create
)

app.get('/:id',
  permissionMiddleware('table.view'),
  validate(globalValidation.detailIdSchema),
  tableController.detail
)

app.put('/:id',
  permissionMiddleware('table.update'),
  validate(tableValidation.updateTableSchema),
  tableController.update
)

app.put('/generate-qr/:id',
  permissionMiddleware('table.update'),
  validate(globalValidation.detailIdSchema),
  tableController.generateQr
)

export default app