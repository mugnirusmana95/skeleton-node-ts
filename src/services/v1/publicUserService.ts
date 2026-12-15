import { AppDataSource } from '~/configs/dataSource'
import moment from 'moment'

import { type TSignInBody } from '~/validations/v1/publicUserValidation'

import { NotFound, BadRequest } from '~/helpers/exceptionHelper'
import encryption from '~/helpers/encryptionHelper'

import repository from '~/repositories'
import { Table } from '~/entities/tableEntity'
import { PublicUserAuth } from '~/entities/publicUserAuthEntity'
import { PublicUser } from '~/entities/publicUserEntity'
import { PhoneCode } from '~/entities/phoneCodeEntity'
import { UserToken, EUserTokenTypeEntity } from '~/entities/userTokenEntity'

export default {
  signIn: async (payload: TSignInBody) => {
    return await AppDataSource.transaction(async (trx) => {
      const tableData = await repository.findBy(Table, {
        field: 'name',
        value: String(payload.table)
      }, trx)
      if (!tableData) {
        throw new NotFound('Table not found')
      }

      const phoneCodeData = await repository.findBy(PhoneCode, {
        field: 'code',
        value: String(payload.phone.phoneCode)
      }, trx)
      if (!phoneCodeData) {
        throw new NotFound('Phone code not found')
      }

      const userPayload = {
        title: payload.title,
        name: payload.name,
        phoneCodeId: phoneCodeData.id,
        phoneNumber: payload.phone.phoneNumber
      }
      const createPublicUserData = await repository.create(PublicUser, userPayload, trx)

      const publicUserData = await repository.findBy(PublicUser, {
        field: 'id',
        value: createPublicUserData.id,
        withRelation: [
          { relation: 'publicUser.phoneCode', alias: 'phoneCode' },
          { relation: 'phoneCode.country', alias: 'country' },
        ]
      }, trx)

      if (!publicUserData) {
        throw new NotFound('User not found')
      }

      const findPublicUserData = await repository.find(PublicUserAuth, {
        where: {
          condition: 'publicUserAuth.tableId = :tableId and publicUserAuth.isActive = :isActive',
          value: {
            tableId: tableData.id,
            isActive: true
          },
        }
      })

      if (findPublicUserData) {
        throw new BadRequest(`Table ${tableData.name} already used by someone else`)
      }

      const publicUserAuthPayload = {
        tableId: tableData.id,
        publicUserId: publicUserData.id,
        isActive: true
      }

      const publicUserAuthData = await repository.create(PublicUserAuth, publicUserAuthPayload, trx)

      const expiredDays = 7
      const tokenExpiredAt = moment().add(expiredDays, 'days')

      const token = encryption.encode({
        publicUserId: publicUserData.id,
        publicUserAuthId: publicUserAuthData.id,
        expiredAt: tokenExpiredAt.toISOString()
      })

      await repository.update(UserToken, {
        where: {
          condition: 'userToken.publicUserId = :publicUserId AND userToken.type = :userType',
          value: {
            publicUserId: publicUserData.id,
            userType: EUserTokenTypeEntity.AUTH_PUBLIC_USER,
          }
        },
      }, {
        isActive: false
      }, trx)

      await repository.create(UserToken, {
        publicUserId: publicUserData.id,
        type: EUserTokenTypeEntity.AUTH_PUBLIC_USER,
        isActive: true,
        token,
        expiredAt: tokenExpiredAt.toDate(),
      }, trx)

      return {
        token: {
          type: 'PublicUser',
          value: token,
          expiredAt: tokenExpiredAt.toDate()
        },
        user: publicUserData
      }
    })
  },

  signOut: async (req: Req) => {
    return await AppDataSource.transaction(async (trx) => {
      const publicUserId = String(req.authPublicUser?.publicUserId)
      const publicUserAuthId = String(req.authPublicUser?.publicUserAuthId)

      await repository.update(UserToken, {
        where: {
          condition: 'userToken.publicUserId = :publicUserId',
          value: {
            publicUserId,
          }
        },
      }, {
        isActive: false
      }, trx)

      await repository.update(PublicUserAuth, {
        where: {
          condition: 'publicUserAuth.id = :publicUserAuthId',
          value: {
            publicUserAuthId,
          }
        },
      }, {
        isActive: false
      }, trx)

      return null
    })

  },

  profile: async (req: Req) => {
    const publicUserId = String(req.authPublicUser?.publicUserId)
    const publicUserAuthId = String(req.authPublicUser?.publicUserAuthId)

    const publicUserData = await repository.findBy(PublicUser, {
      field: 'id',
      value: publicUserId,
      withRelation: [
        { relation: 'publicUser.phoneCode', alias: 'phoneCode' },
        { relation: 'phoneCode.country', alias: 'country' },
      ]
    })

    if (!publicUserData) {
      throw new NotFound('User not found')
    }

    const publicUserAuthData = await repository.findBy(PublicUserAuth, {
      field: 'id',
      value: publicUserAuthId,
      withRelation: [
        { relation: 'publicUserAuth.table', alias: 'table' }
      ]
    })

    if (!publicUserAuthData) {
      throw new NotFound('User auth not found')
    }

    if (!publicUserAuthData?.table) {
      throw new NotFound('Table auth not found')
    }

    return {
      publicUser: publicUserData,
      table: publicUserAuthData.table
    }
  },
}