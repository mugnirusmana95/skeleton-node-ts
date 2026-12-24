import { AppDataSource } from '~/configs/dataSource'
import { parseParams } from '~/helpers/paramHelper'
import { NotFound, BadRequest } from '~/helpers/exceptionHelper'
import repository, { TResGetListPaginate } from '~/repositories'
import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'
import { type TUpdateMenuMetaOptionBody } from '~/validations/v1/menuMetaOptionValidation'

export default {
  getList: async (req: Req): TResGetListPaginate<MenuMetaOption> => {
    const params = parseParams(req)
    return await repository.getListPaginate(MenuMetaOption, params)
  },

  detail: async (id: string): Promise<MenuMetaOption | null> => {
    const data = await repository.findBy(MenuMetaOption, {
      field: 'id',
      value: id,
      withRelation: [
        { relation: 'menuMetaOption.menuMeta', alias: 'menuMeta' }
      ]
    })

    if (!data) throw new NotFound('Menu meta option not found')

    return data
  },

  update: async (id: string, payload: TUpdateMenuMetaOptionBody): Promise<MenuMetaOption | null> => {
    return AppDataSource.transaction(async (trx) => {
      const data = await repository.findBy(MenuMetaOption, {
        field: 'id',
        value: id
      }, trx)

      if (!data) throw new NotFound('Menu meta option not found')

      let sequence: number = data.sequence

      if (payload.menuMetaId && payload.menuMetaId !== data.menuMetaId) {
        const maxSequence = await repository.maxBy(MenuMetaOption, {
          field: 'menuMetaId',
          value: payload.menuMetaId,
          maxColumn: 'sequence'
        }, trx)

        sequence = maxSequence ? Number(maxSequence) + 1 : 1
      }

      const menuMetaOptionPayload: Partial<MenuMetaOption> = {
        menuMetaId: payload.menuMetaId,
        name: payload.name,
        additionalPrice: payload.additionalPrice,
        isActive: payload.isActive,
        sequence
      }

      await repository.updateBy(MenuMetaOption, {
        field: 'id',
        value: id
      }, menuMetaOptionPayload, trx)

      const result = await repository.findBy(MenuMetaOption, {
        field: 'id',
        value: id,
        withRelation: [
          { relation: 'menuMetaOption.menuMeta', alias: 'menuMeta' }
        ]
      }, trx)

      return result
    })
  },

  delete: async (id: string, permanentDelete: boolean): Promise<MenuMetaOption | null> => {
    return AppDataSource.transaction(async (trx) => {
      const data = await repository.findBy(MenuMetaOption, {
        field: 'id',
        value: id,
        withRelation: [
          { relation: 'menuMetaOption.menuMeta', alias: 'menuMeta' }
        ]
      }, trx)

      if (!data) throw new NotFound('Feature not found')

      if (data.menuMeta?.id) throw new BadRequest('Menu meta option already used')

      await repository.deleteBy(MenuMetaOption, {
        field: 'id',
        value: id,
        permanentDelete
      }, trx)

      return data
    })
  }
}