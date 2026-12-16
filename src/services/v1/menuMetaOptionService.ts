import { AppDataSource } from '~/configs/dataSource'
import { parseParams } from '~/helpers/paramHelper'
import { NotFound, BadRequest } from '~/helpers/exceptionHelper'
import repository, { TResGetListPaginate } from '~/repositories'
import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'

export default {
  getList: async (req: Req): TResGetListPaginate<MenuMetaOption> => {
    const params = parseParams(req)
    return await repository.getListPaginate(MenuMetaOption, params)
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