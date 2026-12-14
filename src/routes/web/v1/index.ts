import express from 'express'
import path from 'node:path'

import { setupView } from '~/configs/view'

import fixedPublicRouterMiddleware from '~/middlewares/fixedPublicRouterMiddleware'

import { RenderView } from '~/helpers/renderViewHelper'

import userRoute from '~/routes/web/v1/userRoute'

const app = express()

setupView(app)
app.use(fixedPublicRouterMiddleware)

app.get('/', (req, res) => {
  return RenderView(res, '', { title: process.env.NAME })
})

app.use('/users', userRoute)

export default app
