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
import menuRoute from '~/routes/api/v1/menuRoute'
import menuCategoryRoute from '~/routes/api/v1/menuCategoryRoute'
import menuMetaRoute from '~/routes/api/v1/menuMetaRoute'
import menuMetaOptionRoute from '~/routes/api/v1/menuMetaOptionRoute'

const app = express()

app.use('/auth', authRoute)

app.use('/fe/public-user', publicUserRoute)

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

app.use(
  '/menu-category',
  authMiddleware,
  menuCategoryRoute
)

app.use(
  '/menu',
  authMiddleware,
  menuRoute
)

app.use(
  '/menu-meta',
  authMiddleware,
  menuMetaRoute
)

app.use(
  '/menu-meta-options',
  authMiddleware,
  menuMetaOptionRoute
)

export default app