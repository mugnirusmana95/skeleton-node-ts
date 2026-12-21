import { response } from '~/helpers/responseHelper'
import { parseParams } from '~/helpers/paramHelper'

import publicUserService from '~/services/v1/publicUserService'
import menuService from '~/services/v1/menuService'
import menuGroupDisplayService from '~/services/v1/menuGroupDisplayService'
import tableService from '~/services/v1/tableService'
import phoneCodeService from '~/services/v1/phoneCodeService'
import menuCategoryService from '~/services/v1/menuCategoryService'

export default {
  signIn: async (req: Req, res: Res) => {
    const payload = req.body
    const data = await publicUserService.signIn(payload)

    const { token, user } = data

    res.cookie('publicUserToken', `${token.type} ${token.value}`, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      expires: new Date(token.expiredAt),
      path: '/',
    })

    return response(res, {
      status: 200,
      data: user,
      message: 'Data successfully saved',
    })
  },

  signOut: async (req: Req, res: Res) => {
    const data = await publicUserService.signOut(req)
    res.clearCookie('publicUserToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    })

    return response(res, {
      status: 200,
      data,
      message: 'Successfully sign out',
    })
  },

  profile: async (req: Req, res: Res) => {
    const data = await publicUserService.profile(req)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  },

  menu: async (req: Req, res: Res) => {
    const params = parseParams(req, 'body')
    const data = await menuService.getList(params)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  menuGroupDisplay: async (req: Req, res: Res) => {
    const data = await menuGroupDisplayService.show()

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  masterTables: async (req: Req, res: Res) => {
    const params = parseParams(req, 'body')
    const data = await tableService.getList(params)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  masterPhoneCodes: async (req: Req, res: Res) => {
    const params = parseParams(req, 'body')
    const data = await phoneCodeService.getList(params)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  },

  masterMenuCategory: async (req: Req, res: Res) => {
    const params = parseParams(req, 'body')
    const data = await menuCategoryService.getList(params)

    return response(res, {
      status: 200,
      data,
      message: 'Success'
    })
  }
}