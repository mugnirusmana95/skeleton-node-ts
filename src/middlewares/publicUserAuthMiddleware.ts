import moment from 'moment'

import { Unauthorized } from '~/helpers/exceptionHelper'

import encryption from '~/helpers/encryptionHelper'

import repository from '~/repositories'
import { PublicUserAuth } from '~/entities/publicUserAuthEntity'
import { UserToken } from '~/entities/userTokenEntity'

const setFalsePublicUserAuth = async (publicUserId: string) => {
  await repository.update(PublicUserAuth, {
    where: {
      condition: 'publicUserAuth.publicUserId = :publicUserId',
      value: {
        publicUserId,
      }
    },
  }, {
    isActive: false
  })
}

const setFalseUserToken = async (publicUserId: string) => {
  await repository.update(UserToken, {
    where: {
      condition: 'userToken.publicUserId = :publicUserId',
      value: {
        publicUserId,
      }
    },
  }, {
    isActive: false
  })
}

export const publicUserAuthMiddleware = async (
  req: Req,
  res: Res,
  next: Next
) => {
  const authorization = req.cookies.publicUserToken

  if (!authorization) {
    throw new Unauthorized('You need fill customer form first to access this feature')
  }

  const tokenTypeAllowed = ['PublicUser', 'Bearer']

  const [tokenType, authToken] = authorization.split(' ')
  if (!tokenTypeAllowed.includes(tokenType)) {
    throw new Unauthorized('Session has timed out or token has expired')
  }

  if (!authToken) {
    throw new Unauthorized('Session has timed out or token has expired')
  }

  const { publicUserId, publicUserAuthId, expiredAt } = encryption.decode(authToken) as { publicUserId: string, publicUserAuthId: string, expiredAt: Date }

  const userToken = await repository.findBy(UserToken, {
    field: 'token',
    value: authToken
  })

  if (!userToken) {
    setFalsePublicUserAuth(publicUserId)
    throw new Unauthorized('Session has timed out or token has expired')
  }

  if (!userToken.isActive) {
    setFalsePublicUserAuth(publicUserId)
    throw new Unauthorized('Session has timed out or token has expired')
  }

  const isExpired = moment().isAfter(userToken.expiredAt)
  if (isExpired) {
    setFalsePublicUserAuth(publicUserId)
    throw new Unauthorized('Session has timed out or token has expired')
  }

  const publicUserAuth = await repository.find(PublicUserAuth, {
    where: {
      condition: 'publicUserAuth.publicUserId = :publicUserId',
      value: { publicUserId }
    }
  })

  if (!publicUserAuth) {
    setFalseUserToken(publicUserId)
    throw new Unauthorized('Session has timed out or token has expired')
  }

  if (!publicUserAuth.isActive) {
    setFalseUserToken(publicUserId)
    throw new Unauthorized('Session has timed out or token has expired')
  }

  req.authPublicUser = {
    type: tokenType,
    token: authToken,
    publicUserId,
    publicUserAuthId,
    expiredAt
  }

  next()
}