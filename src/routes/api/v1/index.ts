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
import menuConfigurationRoute from '~/routes/api/v1/menuConfigurationRoute'
import menuGroupRoute from '~/routes/api/v1/menuGroupRoute'
import menuGroupDisplayRoute from '~/routes/api/v1/menuGroupDisplayRoute'
import tableRoute from '~/routes/api/v1/tableRoute'

const app = express()

app.use('/auth', authRoute)

app.use('/fe/public-user', publicUserRoute)

app.use(
  '/feature',
  authMiddleware,
  permissionMiddleware(['su', 'feature.index']),
  featureRoute
)

app.use(
  '/feature-action',
  authMiddleware,
  permissionMiddleware(['su', 'permission.index']),
  featureActionRoute
)

app.use(
  '/role-permission',
  authMiddleware,
  permissionMiddleware(['su', 'rolepermission.index']),
  rolePermissionRoute
)

app.use(
  '/role',
  authMiddleware,
  roleRoute
)

app.use(
  '/user',
  authMiddleware,
  userRoute
)

app.use(
  '/profile',
  authMiddleware,
  profileRoute
)

app.use(
  '/file',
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
  '/menu-meta-option',
  authMiddleware,
  menuMetaOptionRoute
)

app.use(
  '/menu-configuration',
  authMiddleware,
  menuConfigurationRoute
)

app.use(
  '/menu-group',
  authMiddleware,
  menuGroupRoute
)

app.use(
  '/menu-group-display',
  authMiddleware,
  menuGroupDisplayRoute
)

app.use(
  '/table',
  authMiddleware,
  tableRoute
)

export default app