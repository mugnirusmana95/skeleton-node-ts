import { AppDataSource } from '~/configs/dataSource'
import { NotFound } from '~/helpers/exceptionHelper'
import { parseParams } from '~/helpers/paramHelper'
import repository, {
  TResGetListPaginate,
  type TUpdateManyByItem,
} from '~/repositories'
import { MenuMeta } from '~/entities/menuMetaEntity'
import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'
import { type TCreateMenuMetaBody, TUpdateMenuMetaBody } from '~/validations/v1/menuMetaValidation'


export default {
  getList: async (req: Req): TResGetListPaginate<MenuMeta> => {
    const params = parseParams(req)
    return await repository.getListPaginate(MenuMeta, params)
  },

  create: async (payload: TCreateMenuMetaBody): Promise<MenuMeta | null> => {
    return await AppDataSource.transaction(async (trx) => {
      const { name, isActive, options } = payload
      const menuMetaPayload = {
        name: name,
        isActive: isActive
      }
      const menuMeta = await repository.create(MenuMeta, menuMetaPayload, trx)

      const payloadMenuMetaOptions = []
      for (const item of options) {
        payloadMenuMetaOptions.push({
          menuMetaId: menuMeta.id,
          name: item.name,
          sequence: item.sequence,
          additionalPrice: item.additionalPrice,
          isActive: item.isActive
        })
      }
      await repository.createMany(MenuMetaOption, payloadMenuMetaOptions, trx)

      const data = await repository.findBy(MenuMeta, {
        field: 'id',
        value: menuMeta.id,
        withRelation: [
          { relation: 'menuMeta.menuMetaOptions', alias: 'menuMetaOptions' }
        ]
      }, trx)

      return data
    })
  },

  show: async (id: string): Promise<MenuMeta | null> => {
    const data = await repository.findBy(MenuMeta, {
      field: 'id',
      value: id,
      withRelation: [
        { relation: 'menuMeta.menuMetaOptions', alias: 'menuMetaOptions' }
      ],
      withOrderBy: [
        { orderBy: 'menuMetaOptions.sequence', direction: 'ASC' }
      ]
    })

    return data
  },

  update: async (
    id: string,
    payload: TUpdateMenuMetaBody
  ): Promise<MenuMeta | null> => {
    return await AppDataSource.transaction(async (trx) => {
      const { name, isActive, options } = payload

      await trx.query(`SET CONSTRAINTS "master"."UQ_menuMetaOptions_menuMetaId_sequence" DEFERRED`)

      await repository.updateBy(
        MenuMeta,
        { field: 'id', value: id },
        { name, isActive },
        trx
      )

      const menuMeta = await repository.findBy(
        MenuMeta,
        { field: 'id', value: id },
        trx
      )

      if (!menuMeta) {
        throw new NotFound('Menu meta not found')
      }

      const payloadMenuMetaOptionsCreate: Partial<MenuMetaOption>[] = []
      const payloadMenuMetaOptionsUpdate: TUpdateManyByItem<MenuMetaOption>[] = []
      const payloadMenuMetaOptionsRemoveRelation: TUpdateManyByItem<MenuMetaOption>[] = []

      for (const item of options) {
        if (item.id) {
          payloadMenuMetaOptionsUpdate.push({
            filter: { field: 'id', value: item.id },
            payload: {
              name: item.name,
              sequence: item.sequence,
              additionalPrice: item.additionalPrice,
              isActive: item.isActive,
            },
          })
        } else {
          payloadMenuMetaOptionsCreate.push({
            menuMetaId: menuMeta.id,
            name: item.name,
            sequence: item.sequence,
            additionalPrice: item.additionalPrice,
            isActive: item.isActive,
          })
        }
      }

      const existingOptions = await repository.getBy(
        MenuMetaOption,
        { field: 'menuMetaId', value: menuMeta.id },
        trx
      )

      const incomingOptionIds = new Set(
        options.flatMap((item) => item.id ? [item.id] : [])
      )

      for (const item of existingOptions) {
        if (!incomingOptionIds.has(item.id)) {
          payloadMenuMetaOptionsRemoveRelation.push({
            filter: { field: 'id', value: item.id },
            payload: {
              menuMetaId: null,
            },
          })
        }
      }

      console.log('Data to Update ', payloadMenuMetaOptionsUpdate)
      console.log('Data to Create ', payloadMenuMetaOptionsCreate)
      console.log('Data to Remove Relation ', payloadMenuMetaOptionsRemoveRelation)

      if (payloadMenuMetaOptionsUpdate.length > 0) {
        await repository.updateManyBy(
          MenuMetaOption,
          payloadMenuMetaOptionsUpdate,
          trx
        )
      }

      if (payloadMenuMetaOptionsCreate.length > 0) {
        await repository.createMany(
          MenuMetaOption,
          payloadMenuMetaOptionsCreate,
          trx
        )
      }

      if (payloadMenuMetaOptionsRemoveRelation.length > 0) {
        await repository.updateManyBy(
          MenuMetaOption,
          payloadMenuMetaOptionsRemoveRelation,
          trx
        )
      }

      return repository.findBy(
        MenuMeta,
        {
          field: 'id',
          value: menuMeta.id,
          withRelation: [
            {
              relation: 'menuMeta.menuMetaOptions',
              alias: 'menuMetaOptions',
            },
          ],
          withOrderBy: [
            {
              orderBy: 'menuMetaOptions.createdAt',
              direction: 'ASC',
            },
          ],
        },
        trx
      )
    })
  }
}