import { TParsedParams } from '~/helpers/paramHelper'

import repository from '~/repositories'
import { Table } from '~/entities/tableEntity'

export default {
  getList: async (params: TParsedParams) => {
    return await repository.getListPaginate(Table, params)
  }
}