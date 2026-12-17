import { response } from '~/helpers/responseHelper'

import menuMetaService from '~/services/v1/menuMetaService'

export default {
  getList: async (req: Req, res: Res) => {
    const data = await menuMetaService.getList(req)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  create: async (req: Req, res: Res) => {
    const data = await menuMetaService.create(req.body)

    return response(res, {
      status: 201,
      data,
      message: 'Success'
    })
  },

  show: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const data = await menuMetaService.show(id)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  update: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const payload = req.body
    const data = await menuMetaService.update(id, payload)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },
}