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

  addToCart: async (params: TAddToCartBody, publicUserId: string): Promise<{
    message: string,
    data: OrderItem | null
  }> => {
    return AppDataSource.transaction(async (trx) => {
      const publicUser = await repository.findBy(PublicUser, {
        field: 'id',
        value: publicUserId
      }, trx)
      if (!publicUser) throw new Unauthorized('User not found')

      const table = await repository.findBy(Table, {
        field: 'id',
        value: params.tableId
      }, trx)
      if (!table) throw new NotFound('Table not found')

      const menu = await repository.findBy(Menu, {
        field: 'id',
        value: params.orderItem.menuId
      }, trx)
      if (!menu) throw new NotFound('Menu not found')

      let order = await repository.find(Order, {
        where: {
          condition: 'order.publicUserId = :publicUserId AND order.status = :status',
          value: { publicUserId, status: EStatusOrder.ACTIVE }
        }
      }, trx)

      let message: string = ''

      if (!order) {
        message = 'Item successfully added to cart'
        const createOrderPayload = {
          tableId: params.tableId,
          publicUserId,
          publicUserName: publicUser.name,
          status: EStatusOrder.ACTIVE_ON_CART
        }
        order = await repository.create(Order, createOrderPayload, trx)

        // 1 order = 1 group chat; staff ditambahkan nanti lewat addMember
        await createOrderRoom(trx, order.id, [
          { actorType: 'public', actorId: publicUser.id, actorName: publicUser.name, role: 'user' }
        ])
      } else {
        message = `Item successfully added to cart, with existing transaction ${order.orderNumber}`
      }

      if (!order) throw new NotFound('Order not found')

      const incomingMetas = params.orderItem.menuMetas ?? []
      const resolvedOptions: Array<{
        menuMetaId: string
        menuMetaOptionId: string
        metaName: string
        optionName: string
        additionalPrice: number
      }> = []

      for (const item of incomingMetas) {
        const menuMeta = await repository.findBy(MenuMeta, {
          field: 'id',
          value: item.menuMetaId
        }, trx)
        if (!menuMeta) throw new NotFound('Menu Meta not found')

        const menuMetaOption = await repository.findBy(MenuMetaOption, {
          field: 'id',
          value: item.menuMetaOptionId
        }, trx)
        if (!menuMetaOption) throw new NotFound('Menu Meta Option not found')

        resolvedOptions.push({
          menuMetaId: menuMeta.id,
          menuMetaOptionId: menuMetaOption.id,
          metaName: menuMeta.name,
          optionName: menuMetaOption.name,
          additionalPrice: menuMetaOption.additionalPrice
        })
      }

      const buildOptionSignature = (
        options: Array<{ menuMetaId?: string | null; menuMetaOptionId?: string | null }>
      ): string => {
        return options
          .map((opt) => `${opt.menuMetaId ?? ''}:${opt.menuMetaOptionId ?? ''}`)
          .sort()
          .join('|')
      }

      const incomingSignature = buildOptionSignature(resolvedOptions)

      const existingItems = await repository.get(OrderItem, {
        where: {
          condition: 'orderItem.orderId = :orderId AND orderItem.menuId = :menuId',
          value: { orderId: order.id, menuId: menu.id }
        },
        withRelation: [
          { relation: 'orderItem.orderItemOptions', alias: 'orderItemOptions' }
        ]
      }, trx)

      const matchedOrderItem = existingItems.find((existing) => {
        const existingOptions = existing.orderItemOptions ?? []
        if (existingOptions.length !== resolvedOptions.length) return false

        const existingSignature = buildOptionSignature(existingOptions)
        return existingSignature === incomingSignature
      })

      let targetOrderItemId: string

      if (matchedOrderItem) {
        const newQty = matchedOrderItem.qty + params.orderItem.qty
        await repository.updateBy(OrderItem, {
          field: 'id',
          value: matchedOrderItem.id,
        }, {
          qty: newQty
        }, trx)

        targetOrderItemId = matchedOrderItem.id
      } else {
        const totalAdditionalPrice = resolvedOptions.reduce(
          (sum, opt) => sum + Number(opt.additionalPrice || 0),
          0
        )

        const createOrderItemPayload = {
          orderId: order.id,
          menuId: menu.id,
          menuName: menu.name,
          basePrice: menu.basePrice ?? 0,
          realPrice: (menu.basePrice ?? 0) + totalAdditionalPrice,
          servingType: params.orderItem.servingType,
          qty: params.orderItem.qty,
          status: EStatusOrderItem.ORDERED,
          note: params.orderItem.note ?? ''
        }
        const orderItem = await repository.create(OrderItem, createOrderItemPayload, trx)

        const createOrderItemStatusHistoryPayload = {
          orderItemId: orderItem.id,
          status: EStatusOrderItem.ORDERED,
          updatedBy: publicUser.id,
          updatedByName: publicUser.name,
          updatedByRoleName: 'User',
          note: params.orderItem.note ?? ''
        }
        await repository.create(OrderItemStatusHistory, createOrderItemStatusHistoryPayload, trx)

        for (const opt of resolvedOptions) {
          await repository.create(OrderItemOption, {
            orderItemId: orderItem.id,
            menuMetaId: opt.menuMetaId,
            menuMetaOptionId: opt.menuMetaOptionId,
            metaName: opt.metaName,
            optionName: opt.optionName,
            additionalPrice: opt.additionalPrice
          }, trx)
        }

        targetOrderItemId = orderItem.id
      }

      const data = await repository.findBy(OrderItem, {
        field: 'id',
        value: targetOrderItemId,
        withRelation: [
          { relation: 'orderItem.order', alias: 'order' },
          { relation: 'orderItem.menu', alias: 'menu' },
          { relation: 'orderItem.orderItemStatusHistories', alias: 'orderItemStatusHistories' },
          { relation: 'orderItem.orderItemOptions', alias: 'orderItemOptions' },
          { relation: 'orderItemOptions.menuMeta', alias: 'menuMeta' },
          { relation: 'orderItemOptions.menuMetaOption', alias: 'menuMetaOption' },
        ]
      }, trx)

      return {
        data,
        message
      }
    })
  },

  getCart: async (publicUserId: string): Promise<OrderItem[]> => {
    const orderItem = await repository.get(OrderItem, {
      where: {
        condition: 'orderItem.order.publicUserId = :publicUserId, orderItem.status = :status',
        value: { publicUserId, status: EStatusOrderItem.ORDERED }
      },
      withRelation: [
        { relation: 'orderItem.order', alias: 'order' },
        { relation: 'orderItem.menu', alias: 'menu' },
        { relation: 'orderItem.orderItemStatusHistories', alias: 'orderItemStatusHistories' },
        { relation: 'orderItem.orderItemOptions', alias: 'orderItemOptions' },
        { relation: 'orderItemOptions.menuMeta', alias: 'menuMeta' },
        { relation: 'orderItemOptions.menuMetaOption', alias: 'menuMetaOption' },
      ]
    })

    return orderItem
  },

  getTransaction: async (params: TParsedParams): TResGetListPaginate<Order> => {
    const orders = await repository.getListPaginate(Order, params)
    return orders
  },

  getDetailTransaction: async (orderNumber: string): Promise<Order | null> => {
    const order = await repository.findBy(Order, {
      field: 'orderNumber',
      value: orderNumber
    })
    if (!order) throw new NotFound('Order not found')

    return order
  },
}