import { response, fileResponse } from '~/helpers/responseHelper'
import { parseParams } from '~/helpers/paramHelper'

import tableService from '~/services/v1/tableService'

export default {
  getList: async (req: Req, res: Res) => {
    const params = parseParams(req)
    const data = await tableService.getList(params)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  create: async (req: Req, res: Res) => {
    const payload = req.body
    const data = await tableService.create(payload)

    return response(res, {
      status: 201,
      data,
      message: 'Success'
    })
  },

  detail: async (req: Req, res: Res) => {
    const id = String(req.params?.id)
    const data = await tableService.detail(id)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  update: async (req: Req, res: Res) => {
    const id = String(req.params?.id)
    const payload = req.body
    const data = await tableService.update(id, payload)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  generateQr: async (req: Req, res: Res) => {
    const id = String(req.params?.id)
    const data = await tableService.generateQr(id)

    return fileResponse(res, {
      buffer: data.buffer,
      filename: data.filename,
      contentType: data.contentType,
    })
  },
}