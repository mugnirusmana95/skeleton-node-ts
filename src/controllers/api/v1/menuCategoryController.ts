import { response } from '~/helpers/responseHelper'
import { parseParams } from '~/helpers/paramHelper'

import menuCategoryService from '~/services/v1/menuCategoryService'

export default {
  getList: async (req: Req, res: Res) => {
    const params = parseParams(req)
    const data = await menuCategoryService.getList(params)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  create: async (req: Req, res: Res) => {
    const file = req.file
    const data = await menuCategoryService.create(req.body, file, req.auth?.userId)

    return response(res, {
      status: 201,
      data,
      message: 'Success'
    })
  },

  show: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const data = await menuCategoryService.show(id)
    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  update: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const file = req.file
    const data = await menuCategoryService.update(id, req.body, file, req.auth?.userId)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  delete: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const permanentDelete = req.body?.permanentDelete
    const data = await menuCategoryService.delete(id, permanentDelete)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  }
}