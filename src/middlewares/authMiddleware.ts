import moment from 'moment'

import { Unauthorized } from '~/helpers/exceptionHelper'

import encryption from '~/helpers/encryptionHelper'

import repository from '~/repositories'
import { UserToken } from '~/entities/userTokenEntity'

export const authMiddleware = async (
  req: Req,
  res: Res,
  next: Next
) => {
  const authorization = req.cookies.token

  if (!authorization) {
    throw new Unauthorized('This action need an authentication, login first to access this feature')
  }

  const [tokenType, authToken] = authorization.split(' ')
  if (tokenType !== 'Bearer') {
    throw new Unauthorized('Session has timed out or token has expired')
  }

  if (!authToken) {
    throw new Unauthorized('Session has timed out or token has expired')
  }

  const { userId, profileId, expiredAt } = encryption.decode(authToken) as { userId: string, profileId: string, expiredAt: Date }

  const userToken = await repository.findBy(UserToken, {
    field: 'token',
    value: authToken
  })

  console.log('userToken ', userToken)

  if (!userToken) {
    throw new Unauthorized('Session has timed out or token has expired')
  }

  if (!userToken.isActive) {
    throw new Unauthorized('Session has timed out or token has expired')
  }

  const isExpired = moment().isAfter(userToken.expiredAt)
  if (isExpired) {
    throw new Unauthorized('Session has timed out or token has expired')
  }

  req.auth = {
    type: tokenType,
    token: authToken,
    userId,
    profileId,
    expiredAt
  }

  next()
}
