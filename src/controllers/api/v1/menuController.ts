import { parseParams } from '~/helpers/paramHelper'
import { response } from '~/helpers/responseHelper'

import menuService from '~/services/v1/menuService'

export default {
  getList: async (req: Req, res: Res) => {
    const params = parseParams(req)
    const data = await menuService.getList(params)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  create: async (req: Req, res: Res) => {
    const image = req.file
    const data = await menuService.create(req.body, image, req.auth?.userId)

    return response(res, {
      status: 201,
      data,
      message: 'Success'
    })
  },

  show: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const data = await menuService.show(id)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  update: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const image = req.file
    const data = await menuService.update(id, req.body, image, req.auth?.userId)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  delete: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const permanentDelete = req.body.permanentDelete

    const data = await menuService.delete(id, permanentDelete)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },
}