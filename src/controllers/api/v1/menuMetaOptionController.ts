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
  },

  detail: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const data = await menuMetaOptionService.detail(id)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  },

  update: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const data = await menuMetaOptionService.update(id, req.body)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  },

  delete: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const permanentDelete = req.body.permanentDelete === true ? true : false
    const data = await menuMetaOptionService.delete(id, permanentDelete)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  },
}