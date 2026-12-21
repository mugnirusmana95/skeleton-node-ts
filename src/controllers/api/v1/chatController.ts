import { getActorFromReq } from '~/helpers/actorHelper'
import { response } from '~/helpers/responseHelper'
import {
  getRoomByOrderId,
  joinRoomAsStaff,
  listMembers,
  listMessages,
  listRooms,
  sendMessage,
} from '~/services/v1/chatService'

export default {
  listRooms: async (req: Req, res: Res) => {
    const actor = getActorFromReq(req)
    const data = await listRooms(actor)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  },

  getRoomByOrder: async (req: Req, res: Res) => {
    const actor = getActorFromReq(req)
    const orderId = String(req.params.orderId)
    const data = await getRoomByOrderId(actor, orderId)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  },

  joinRoom: async (req: Req, res: Res) => {
    const actor = getActorFromReq(req)
    const roomId = String(req.params.roomId)
    const data = await joinRoomAsStaff(actor, roomId)

    return response(res, {
      status: 200,
      data,
      message: 'Successfully joined chat room',
    })
  },

  listMembers: async (req: Req, res: Res) => {
    const actor = getActorFromReq(req)
    const roomId = String(req.params.roomId)
    const data = await listMembers(actor, roomId)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  },

  listMessages: async (req: Req, res: Res) => {
    const actor = getActorFromReq(req)
    const roomId = String(req.params.roomId)
    const before = req.query.before
      ? new Date(String(req.query.before))
      : undefined

    const data = await listMessages(actor, roomId, before)

    return response(res, {
      status: 200,
      data,
      message: 'Success',
    })
  },

  sendMessage: async (req: Req, res: Res) => {
    const actor = getActorFromReq(req)
    const roomId = String(req.params.roomId)
    const { clientMessageId, body } = req.body as {
      clientMessageId: string
      body: string
    }

    const data = await sendMessage(actor, roomId, clientMessageId, body)

    return response(res, {
      status: 201,
      data,
      message: 'Message sent',
    })
  },
}
