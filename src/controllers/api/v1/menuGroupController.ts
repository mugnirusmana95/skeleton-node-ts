import { response } from '~/helpers/responseHelper'

import menuGroupService from '~/services/v1/menuGroupService'

export default {
  getList: async (req: Req, res: Res) => {
    const data = await menuGroupService.getList(req)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  create: async (req: Req, res: Res) => {
    const data = await menuGroupService.create(req.body, req.file, req.auth?.userId)

    return response(res, {
      status: 201,
      data,
      message: 'Success'
    })
  },

  show: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const data = await menuGroupService.show(id)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  update: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const data = await menuGroupService.udpate(id, req.body, req.file, req.auth?.userId)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  delete: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const permanentDelete = req.body.permanentDelete
    const data = await menuGroupService.delete(id, permanentDelete)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },
}