import moment from 'moment'

import { BadRequest, Unauthorized } from '~/helpers/exceptionHelper'

import encryption from '~/helpers/encryptionHelper'

import repository from '~/repositories'
import { UserToken } from '~/entities/userTokenEntity'

export const authRefreshTokenMiddleware = async (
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

  if (!userToken) {
    throw new Unauthorized('Session has timed out or token has expired')
  }

  if (userToken?.isActive) {
    throw new BadRequest('Current token still active and valid')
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
