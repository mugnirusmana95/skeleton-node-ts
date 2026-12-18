import { response } from '~/helpers/responseHelper'

import menuGroupDisplayService from '~/services/v1/menuGroupDisplayService'

export default {
  show: async (req: Req, res: Res) => {
    const data = await menuGroupDisplayService.show()

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  update: async (req: Req, res: Res) => {
    const data = await menuGroupDisplayService.update(req.body)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  }
}