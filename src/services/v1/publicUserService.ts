import { AppDataSource } from '~/configs/dataSource'
import moment from 'moment'

import { type TSignInBody, type TAddToCartBody } from '~/validations/v1/publicUserValidation'

import { NotFound, BadRequest, Unauthorized } from '~/helpers/exceptionHelper'
import encryption from '~/helpers/encryptionHelper'
import { TParsedParams } from '~/helpers/paramHelper'
import { TResGetListPaginate } from '~/helpers/paginationHelper'

import repository from '~/repositories'
import { createOrderRoom } from '~/services/v1/chatService'
import { Table } from '~/entities/tableEntity'
import { Menu } from '~/entities/menuEntity'
import { MenuMeta } from '~/entities/menuMetaEntity'
import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'
import { PublicUserAuth } from '~/entities/publicUserAuthEntity'
import { PublicUser } from '~/entities/publicUserEntity'
import { PhoneCode } from '~/entities/phoneCodeEntity'
import { Order, EStatusOrder } from '~/entities/orderEntity'
import { OrderItem, EStatusOrderItem, EServingTypeOrderItem } from '~/entities/orderItemEntity'
import { OrderItemStatusHistory } from '~/entities/orderItemStatusHistoryEntity'
import { OrderItemOption } from '~/entities/orderItemOptionEntity'
import { CartOrderItem, EStatusCartOrderItem } from '~/entities/cartOrderItemEntity'
import { CartOrderItemOption } from '~/entities/cartOrderItemOptionEntity'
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
          condition: 'publicUserAuth.tableId = :tableId AND publicUserAuth.isActive = :isActive',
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

  addToCart: async (params: TAddToCartBody, publicUserId: string): Promise<CartOrderItem | null> => {
    return AppDataSource.transaction(async (trx) => {
      const publicUser = await repository.findBy(PublicUser, {
        field: 'id',
        value: publicUserId,
      }, trx)

      if (!publicUser) throw new Unauthorized('User not found')

      const menu = await repository.findBy(Menu, {
        field: 'id',
        value: params.orderItem.menuId,
      }, trx)
      if (!menu) throw new NotFound('Menu not found')

      const normalizedNote = (params.orderItem.note ?? '').trim()
      const incomingMetas = params.orderItem.menuMetas ?? []

      const buildOptionSignature = (
        options: { menuMetaId?: string | null; menuMetaOptionId?: string | null }[]
      ) =>
        options
          .map((opt) => `${opt.menuMetaId ?? ''}:${opt.menuMetaOptionId ?? ''}`)
          .sort()
          .join('|')

      const incomingSignature = buildOptionSignature(incomingMetas)

      const existingCartItems: CartOrderItem[] = (await repository.get(CartOrderItem, {
        where: {
          condition:
            'cartOrderItem.publicUserId = :publicUserId AND cartOrderItem.menuId = :menuId AND cartOrderItem.servingType = :servingType AND cartOrderItem.status = :status AND cartOrderItem.note = :note',
          value: {
            publicUserId: publicUser.id,
            menuId: menu.id,
            servingType: params.orderItem.servingType,
            status: EStatusCartOrderItem.CART,
            note: normalizedNote,
          },
        },
        withRelation: [
          { relation: 'cartOrderItem.cartOrderItemOptions', alias: 'cartOrderItemOptions' },
        ],
      }, trx)) ?? []

      const matchedItem = existingCartItems.find((item) => {
        const existingSignature = buildOptionSignature(
          item.cartOrderItemOptions ?? []
        )
        return existingSignature === incomingSignature
      })

      let targetCartOrderItemId: string

      if (matchedItem) {
        await repository.updateBy(CartOrderItem, {
          field: 'id',
          value: matchedItem.id,
        }, {
          qty: matchedItem.qty + params.orderItem.qty,
        }, trx)

        targetCartOrderItemId = matchedItem.id
      } else {
        const createCartOrderItemPayload = {
          publicUserId: publicUser.id,
          menuId: menu.id,
          menuName: menu.name,
          basePrice: menu.basePrice ?? 0,
          realPrice: menu.realPrice,
          servingType: params.orderItem.servingType,
          qty: params.orderItem.qty,
          status: EStatusCartOrderItem.CART,
          note: normalizedNote,
        }
        const cartOrderItem = await repository.create(CartOrderItem, createCartOrderItemPayload, trx)
        targetCartOrderItemId = cartOrderItem.id

        for (const opt of incomingMetas) {
          const menuMeta = await repository.findBy(MenuMeta, {
            field: 'id',
            value: opt?.menuMetaId,
          }, trx)

          const menuMetaOption = await repository.findBy(MenuMetaOption, {
            field: 'id',
            value: opt?.menuMetaOptionId,
          }, trx)

          await repository.create(CartOrderItemOption, {
            cartOrderItemId: cartOrderItem.id,
            menuMetaId: opt.menuMetaId,
            menuMetaOptionId: opt.menuMetaOptionId,
            metaName: menuMeta?.name,
            optionName: menuMetaOption?.name,
            additionalPrice: menuMetaOption?.additionalPrice,
          }, trx)
        }
      }

      const data = await repository.findBy(CartOrderItem, {
        field: 'id',
        value: targetCartOrderItemId,
        withRelation: [
          { relation: 'cartOrderItem.menu', alias: 'menu' },
          { relation: 'cartOrderItem.cartOrderItemOptions', alias: 'cartOrderItemOptions' },
          { relation: 'cartOrderItemOptions.menuMeta', alias: 'menuMeta' },
          { relation: 'cartOrderItemOptions.menuMetaOption', alias: 'menuMetaOption' },
        ],
      }, trx)

      return data
    })
  },

  getCart: async (publicUserId: string): Promise<CartOrderItem[]> => {
    const orderItem = await repository.get(CartOrderItem, {
      where: {
        condition: 'cartOrderItem.order.publicUserId = :publicUserId, cartOrderItem.status = :status',
        value: { publicUserId, status: EStatusCartOrderItem.CART }
      },
      withRelation: [
        { relation: 'cartOrderItem.menu', alias: 'menu' },
        { relation: 'cartOrderItem.cartOrderItemOptions', alias: 'cartOrderItemOptions' },
        { relation: 'cartOrderItemOptions.menuMeta', alias: 'menuMeta' },
        { relation: 'cartOrderItemOptions.menuMetaOption', alias: 'menuMetaOption' },
      ]
    })

    return orderItem
  },

  paidCart: async () => { },

  getTransaction: async (params: TParsedParams): TResGetListPaginate<Order> => {
    const orders = await repository.getListPaginate(Order, params)
    return orders
  },

  getDetailTransaction: async (orderNumber: string): Promise<Order | null> => {
    const order = await repository.findBy(Order, {
      field: 'orderNumber',
      value: orderNumber,
      withRelation: [
        { relation: 'order.table', alias: 'table' },
        { relation: 'order.publicUser', alias: 'publicUser' },
        { relation: 'order.chatRoom', alias: 'chatRoom' },
        { relation: 'order.orderItems', alias: 'orderItems' },
        { relation: 'orderItems.menu', alias: 'menu' },
        { relation: 'orderItems.orderItemStatusHistories', alias: 'orderItemStatusHistories' },
        { relation: 'orderItems.orderItemOptions', alias: 'orderItemOptions' },
        { relation: 'orderItemOptions.menuMeta', alias: 'menuMeta' },
        { relation: 'orderItemOptions.menuMetaOption', alias: 'menuMetaOption' },
      ]
    })
    if (!order) throw new NotFound('Order not found')

    return order
  },
}