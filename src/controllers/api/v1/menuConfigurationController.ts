import { response } from '~/helpers/responseHelper'
import menuConfigurationService from '~/services/v1/menuConfigurationService'

export default {
  getList: async (req: Req, res: Res) => {
    const data = await menuConfigurationService.getListPaginate(req)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  show: async (req: Req, res: Res) => {
    const menuId = String(req.params.menuId)
    const data = await menuConfigurationService.show(menuId)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  update: async (req: Req, res: Res) => {
    const menuId = String(req.params.menuId)
    const data = await menuConfigurationService.update(menuId, req.body)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },
}