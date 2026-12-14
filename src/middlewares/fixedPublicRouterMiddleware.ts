import express from 'express'
import path from 'node:path'

import { UPLOAD_URL_PATH } from '~/helpers/uploadHelper'
import fileController from '~/controllers/web/v1/fileController'

const app = express()
const PUBLIC_DIR = path.resolve(process.cwd(), 'public')
const isProd = process.env.NODE_ENV === 'production'

app.use(
  '/assets',
  express.static(path.join(PUBLIC_DIR, 'assets'), {
    maxAge: isProd ? '7d' : 0,
  }),
)

app.get('/favicon.ico', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'favicon.ico'), {
    maxAge: isProd ? '7d' : 0,
  })
})

app.get(`/${UPLOAD_URL_PATH}/*path`, fileController.view)

export default app 