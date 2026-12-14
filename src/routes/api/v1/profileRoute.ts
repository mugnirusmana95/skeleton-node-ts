import express from 'express'

import profileController from '~/controllers/api/v1/profileController'

const app = express()

app.get(
  '/',
  profileController.getDetail
)

export default app