import { EntityManager } from 'typeorm'
import { AppDataSource } from "~/configs/dataSource"

import { EUserStatusEntity, User } from '~/entities/userEntity'

import { NotFound } from "~/helpers/exceptionHelper"
import { generateHash, generateRandomText } from "~/helpers/hashHelper"

import { parseParams } from "~/helpers/paramHelper"

import {
  TCreateUserBody,
  TUpdateUserBody,
  TChangeStatusUserBody
} from "~/validations/v1/userValidation"

import repository from '~/repositories'
import { Role } from "~/entities/roleEntity"
import { Profile } from "~/entities/profileEntity"

const detail = async (id: string, trx?: EntityManager) => {
  const user = await repository.findBy(User, {
    field: 'id',
    value: id,
    withRelation: [
      { relation: 'user.profile', alias: 'profile' },
      { relation: 'user.role', alias: 'role' }
    ],
    withOrderBy: [
      { orderBy: 'profile.createdAt', direction: 'DESC' },
      { orderBy: 'role.code' },
      { orderBy: 'role.updatedAt', direction: 'ASC' },
    ]
  }, trx)

  if (!user) throw new NotFound('User not found')

  return user
}

export default {
  getList: async (req: Req) => {
    const params = parseParams(req)
    return await repository.getListPaginate(User, params)
  },

  create: async (payload: TCreateUserBody) => {
    return await AppDataSource.transaction(async (trx) => {
      const role = await repository.findBy(Role, {
        field: 'id',
        value: payload.roleId
      }, trx)
      if (!role) throw new NotFound('Role not found')

      const password = generateRandomText({
        length: 10,
        withCapital: true,
        withSpecialCharacter: true
      })

      const hasedPassword = await generateHash(password)

      const dataUser = await repository.create(User, {
        email: payload.email,
        password: hasedPassword,
        roleId: role.id,
        status: payload.status ?? EUserStatusEntity.INACTIVE,
      }, trx)

      await repository.create(Profile, {
        userId: dataUser.id,
        firstName: payload.firstName,
        middleName: payload.middleName,
        lastName: payload.lastName,
        phoneCodeId: payload.phoneCodeId,
        phoneNumber: payload.phoneNumber,
        address: payload.address,
      }, trx)

      const user = await detail(dataUser.id, trx)
      return user
    })
  },

  getDetail: async (id: string) => {
    const user = await detail(id)
    return user
  },

  update: async (id: string, data: TUpdateUserBody) => {
    return await AppDataSource.transaction(async (trx) => {
      const user = await detail(id, trx)

      await repository.updateBy(User, {
        field: 'id',
        value: user.id
      }, {
        email: data.email,
        roleId: data.roleId,
      }, trx)

      await repository.updateBy(Profile, {
        field: 'userId',
        value: user.id
      }, {
        firstName: data.firstName,
        middleName: data.middleName,
        lastName: data.lastName,
        phoneCodeId: data.phoneCodeId,
        phoneNumber: data.phoneNumber,
        address: data.address
      }, trx)

      return await repository.findBy(User, {
        field: 'id',
        value: id,
        withRelation: [
          { relation: 'user.profile', alias: 'profile' },
          { relation: 'user.role', alias: 'role' }
        ]
      }, trx)
    })
  },

  changeStatus: async (id: string, data: TChangeStatusUserBody) => {
    return await AppDataSource.transaction(async (trx) => {
      const user = await detail(id, trx)

      await repository.updateBy(User, {
        field: 'id',
        value: user.id
      }, {
        status: data.status,
      }, trx)

      return await detail(id)
    })
  },

  resetPassword: async (id: string) => {
    return await AppDataSource.transaction(async (trx) => {
      const user = await detail(id)

      const password = generateRandomText({
        length: 10,
        withCapital: true,
        withSpecialCharacter: true
      })

      const hasedPassword = await generateHash(password)

      await repository.updateBy(User, {
        field: 'id',
        value: user.id
      }, {
        password: hasedPassword,
      }, trx)

      return await detail(id)
    })
  },

  delete: async (id: string, permanentDelete?: boolean) => {
    return await AppDataSource.transaction(async (trx) => {
      const user = await detail(id)

      await repository.deleteBy(User, {
        field: 'id',
        value: user.id,
        permanentDelete
      }, trx)

      return user
    })
  },

  getByStatus: async (status: number) => {
    return await repository.getBy(User, {
      field: 'status',
      value: status,
      withSelect: ['profile.id', 'user.id', 'role.id'],
      withRelation: [
        { relation: 'user.profile', alias: 'profile' },
        { relation: 'user.role', alias: 'role' }
      ],
      withOrderBy: [
        { orderBy: 'profile.createdAt', direction: 'DESC' },
        { orderBy: 'role.code' },
        { orderBy: 'role.updatedAt', direction: 'ASC' },
      ],
      withGroupBy: ['profile.id', 'user.id', 'role.id'],
      // withDeleted: true
    })
  }
}