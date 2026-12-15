import express from 'express'

import { authMiddleware } from '~/middlewares/authMiddleware'
import { permissionMiddleware } from '~/middlewares/permissionMiddleware'

import authRoute from '~/routes/api/v1/authRoute'
import featureRoute from '~/routes/api/v1/featureRoute'
import featureActionRoute from '~/routes/api/v1/featureActionRoute'
import rolePermissionRoute from '~/routes/api/v1/rolePermissionRoute'
import roleRoute from '~/routes/api/v1/roleRoute'
import userRoute from '~/routes/api/v1/userRoute'
import profileRoute from '~/routes/api/v1/profileRoute'
import fileRoute from '~/routes/api/v1/fileRoute'
import publicUserRoute from '~/routes/api/v1/publicUserRoute'

const app = express()

app.use('/auth', authRoute)

app.use('/public-user', publicUserRoute)

app.use(
  '/features',
  authMiddleware,
  permissionMiddleware('su', 'role'),
  featureRoute
)

app.use(
  '/feature-actions',
  authMiddleware,
  permissionMiddleware('su', 'role'),
  featureActionRoute
)

app.use(
  '/feature-permissions',
  authMiddleware,
  permissionMiddleware('su', 'role'),
  featureActionRoute
)

app.use(
  '/role-permissions',
  authMiddleware,
  permissionMiddleware('su', 'role'),
  rolePermissionRoute
)

app.use(
  '/roles',
  authMiddleware,
  roleRoute
)

app.use(
  '/users',
  authMiddleware,
  userRoute
)

app.use(
  '/profile',
  authMiddleware,
  profileRoute
)

app.use(
  '/files',
  fileRoute,
)

export default app