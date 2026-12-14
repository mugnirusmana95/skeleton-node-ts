import express from 'express'

import authController from '~/controllers/api/v1/authController'

import { validate } from '~/middlewares/validationMiddleware'
import { authMiddleware } from '~/middlewares/authMiddleware'
import { authRefreshTokenMiddleware } from '~/middlewares/authRefreshTokenMiddleware'

import authValidation from '~/validations/v1/authValidation'
import { authLimiter, globalLimiter, otpRequestLimiter } from '~/configs/rateLimit'

const app = express()

app.post(
  '/login',
  authLimiter,
  validate(authValidation.loginAuthSchema),
  authController.login
)

app.post(
  '/refresh-token',
  authRefreshTokenMiddleware,
  authController.refreshToken
)

app.post(
  '/activation-request',
  otpRequestLimiter,
  validate(authValidation.activationRequestSchema),
  authController.activationRequest
)

app.post(
  '/activation-submit',
  authLimiter,
  validate(authValidation.activationSubmitSchema),
  authController.activationSubmit
)

app.post(
  '/change-password-request',
  otpRequestLimiter,
  validate(authValidation.changePasswordRequestSchema),
  authController.changePasswordRequest
)

app.post(
  '/change-password-submit',
  authLimiter,
  validate(authValidation.changePasswordSubmitSchema),
  authController.changePasswordSubmit
)

app.post(
  '/logout',
  globalLimiter,
  authMiddleware,
  authController.logout
)

export default app