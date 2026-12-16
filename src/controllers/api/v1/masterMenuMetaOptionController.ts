import { response } from '~/helpers/responseHelper'

import menuMetaOptionService from '~/services/v1/menuMetaOptionService'

export default {
  getList: async (req: Req, res: Res) => {
    const data = await menuMetaOptionService.getList(req)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  }
}