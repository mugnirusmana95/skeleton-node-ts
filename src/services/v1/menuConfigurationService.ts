import { EntityManager } from 'typeorm'

import { AppDataSource } from '~/configs/dataSource'

import { NotFound, BadRequest } from '~/helpers/exceptionHelper'
import { parseParams } from '~/helpers/paramHelper'
import { TArrayRelationType } from '~/helpers/entityHelper'

import { type TUpdateMenuConfigurationBody } from '~/validations/v1/menuConfigurationValidation'

import repository, { type TResGetListPaginate, type TUpdateManyByItem, type TDeleteManyByItem } from '~/repositories'
import { Menu } from '~/entities/menuEntity'
import { MenuConfiguration } from '~/entities/menuConfigurationEntity'

const menuConfigurationRelations: TArrayRelationType = [
  { relation: 'menu.menuCategory', alias: 'menuCategory' },
  { relation: 'menu.file', alias: 'file' },
  { relation: 'menu.menuConfigurations', alias: 'menuConfigurations' },
  { relation: 'menuConfigurations.menuMeta', alias: 'menuMeta' },
  { relation: 'menuMeta.menuMetaOptions', alias: 'menuMetaOptions' },
]

const getMenuDetail = async (id: string, trx?: EntityManager) => {
  const data = await repository.findBy(Menu, {
    field: 'id',
    value: id,
    withRelation: menuConfigurationRelations,
    withOrderBy: [
      { orderBy: 'menuConfigurations.sequence', direction: 'ASC' },
      { orderBy: 'menuMetaOptions.sequence', direction: 'ASC' },
    ],
  }, trx)

  if (!data) {
    throw new NotFound('Menu not found')
  }

  return data
}

export default {
  getListPaginate: async (req: Req): TResGetListPaginate<Menu> => {
    const params = parseParams(req)
    return await repository.getListPaginate(Menu, params, menuConfigurationRelations)
  },

  show: async (menuId: string) => getMenuDetail(menuId),

  update: async (menuId: string, payload: TUpdateMenuConfigurationBody) => {
    return AppDataSource.transaction(async (trx) => {
      const { isActive, configurations } = payload

      await trx.query(`SET CONSTRAINTS "master"."UQ_menuConfigurations_menuId_sequence" DEFERRED`)

      const menu = await repository.findBy(Menu, {
        field: 'id',
        value: menuId
      }, trx)

      if (!menu) {
        throw new NotFound('Menu not found')
      }

      await repository.updateBy(Menu, {
        field: 'id',
        value: menuId
      }, { isActive }, trx)

      const payloadMenuConfigurationCreate: Partial<MenuConfiguration>[] = []
      const payloadMenuConfigurationUpdate: TUpdateManyByItem<MenuConfiguration>[] = []
      const payloadMenuConfigurationDelete: string[] = []

      for (const item of configurations) {
        if (item.id) {
          payloadMenuConfigurationUpdate.push({
            filter: { field: 'id', value: item.id },
            payload: {
              menuId: menuId,
              menuMetaId: item.menuMetaId,
              sequence: item.sequence,
              inputType: item.inputType,
              minSelect: item.minSelect,
              maxSelect: item.maxSelect,
              description: item.description ?? null,
            }
          })
        } else {
          payloadMenuConfigurationCreate.push({
            menuId: menuId,
            menuMetaId: item.menuMetaId,
            sequence: item.sequence,
            inputType: item.inputType,
            minSelect: item.minSelect,
            maxSelect: item.maxSelect,
            description: item.description ?? null,
          })
        }
      }

      const existingConfigurations = await repository.getBy(
        MenuConfiguration,
        { field: 'menuId', value: menu.id },
        trx
      )

      const incomingConfigurationIds = new Set(
        configurations.flatMap((item) => item.id ? [item.id] : [])
      )

      for (const item of existingConfigurations) {
        if (!incomingConfigurationIds.has(item.id)) {
          payloadMenuConfigurationDelete.push(item.id)
        }
      }

      if (payloadMenuConfigurationDelete.length > 0) {
        await repository.deleteManyBy(
          MenuConfiguration,
          {
            field: 'id',
            values: payloadMenuConfigurationDelete,
            permanentDelete: true
          },
          trx
        )
      }

      if (payloadMenuConfigurationUpdate.length > 0) {
        await repository.updateManyBy(
          MenuConfiguration,
          payloadMenuConfigurationUpdate,
          trx
        )
      }

      if (payloadMenuConfigurationCreate.length > 0) {
        await repository.createMany(
          MenuConfiguration,
          payloadMenuConfigurationCreate,
          trx
        )
      }

      return await getMenuDetail(menuId, trx)
    })
  }
}