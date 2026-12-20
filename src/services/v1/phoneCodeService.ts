import { TParsedParams } from '~/helpers/paramHelper'

import repository from '~/repositories'
import { PhoneCode } from '~/entities/phoneCodeEntity'

export default {
  getList: async (params: TParsedParams) => {
    const data = await repository.getListPaginate(PhoneCode, params)
    return data
  }
}