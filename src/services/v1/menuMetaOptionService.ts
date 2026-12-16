import { parseParams } from '~/helpers/paramHelper'
import repository, { TResGetListPaginate } from '~/repositories'
import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'

export default {
  getList: async (req: Req): TResGetListPaginate<MenuMetaOption> => {
    const params = parseParams(req)
    return await repository.getListPaginate(MenuMetaOption, params)
  }
}