import { response } from '~/helpers/responseHelper'

import fileService from '~/services/v1/fileService'

export default {
  getList: async (req: Req, res: Res) => {
    const data = await fileService.getList(req)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  },

  getDetail: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const data = await fileService.find(id)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  },

  update: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const isActive = Boolean(req?.body?.isActive)

    const data = await fileService.activation(id, isActive)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  },

  delete: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const data = await fileService.remove(id)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  },

  getUrl: async (req: Req, res: Res) => {
    const id = String(req.params.id)
    const data = await fileService.getUrl(id)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  }
}