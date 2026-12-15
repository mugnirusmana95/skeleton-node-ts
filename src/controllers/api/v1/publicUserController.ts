import { response } from '~/helpers/responseHelper'

import publicUserService from '~/services/v1/publicUserService'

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
  }
}