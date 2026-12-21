import { getActorFromReq } from '~/helpers/actorHelper'
import { response } from '~/helpers/responseHelper'
import {
  countUnread,
  listNotifications,
  markAllAsRead,
  markAsRead,
} from '~/services/v1/notificationService'

export default {
  list: async (req: Req, res: Res) => {
    const actor = getActorFromReq(req)
    const before = req.query.before
      ? new Date(String(req.query.before))
      : undefined

    const [list, unreadCount] = await Promise.all([
      listNotifications(actor, before),
      countUnread(actor),
    ])

    return response(res, {
      status: 200,
      data: { list, unreadCount },
      message: 'Success',
    })
  },

  unreadCount: async (req: Req, res: Res) => {
    const actor = getActorFromReq(req)
    const unreadCount = await countUnread(actor)

    return response(res, {
      status: 200,
      data: { unreadCount },
      message: 'Success',
    })
  },

  markAsRead: async (req: Req, res: Res) => {
    const actor = getActorFromReq(req)
    const id = String(req.params.id)
    const result = await markAsRead(actor, id)

    return response(res, {
      status: 200,
      data: { updated: (result.affected ?? 0) > 0 },
      message: 'Notification marked as read',
    })
  },

  markAllAsRead: async (req: Req, res: Res) => {
    const actor = getActorFromReq(req)
    const result = await markAllAsRead(actor)

    return response(res, {
      status: 200,
      data: { affected: result.affected ?? 0 },
      message: 'All notifications marked as read',
    })
  },
}
