import type { Server as HttpServer } from 'node:http'
import { createAdapter } from '@socket.io/redis-adapter'
import cookieParser from 'cookie-parser'
import type { Redis } from 'ioredis'
import { Server, Socket } from 'socket.io'
import { z } from 'zod'

import { createRedisConnection, REDIS_ENABLED } from '~/configs/redis'
import { Actor, actorKey } from '~/helpers/actorHelper'
import { authMiddleware } from '~/middlewares/authMiddleware'
import { publicUserAuthMiddleware } from '~/middlewares/publicUserAuthMiddleware'
import { assertMember, saveMessage } from '~/services/v1/chatService'

let io: Server | undefined

export const getIO = () => {
  if (!io) throw new Error('Socket.IO is not set up')
  return io
}

export const emitToRoom = (room: string, event: string, data: unknown) => {
  io?.to(room).emit(event, data)
}

const handshakeSchema = z.object({
  as: z.enum(['staff', 'customer']),
  deviceId: z.string().min(8).max(100),
})

const messageSchema = z.object({
  roomId: z.uuid(),
  clientMessageId: z.string().min(1).max(64),
  body: z.string().trim().min(1).max(2000),
})

type Ack = (res: { ok: boolean; data?: unknown; message?: string }) => void

// pakai middleware auth yang sama dengan REST, token dibaca dari cookie
const authenticate = async (as: 'staff' | 'customer', cookies: unknown): Promise<Actor> => {
  const req = { cookies: cookies ?? {} } as Req
  const res = {} as Res

  if (as === 'staff') {
    await authMiddleware(req, res, () => { })
    return { type: 'user', id: req.auth!.userId, expiredAt: new Date(req.auth!.expiredAt) }
  }

  await publicUserAuthMiddleware(req, res, () => { })
  return { type: 'public', id: req.authPublicUser!.publicUserId, expiredAt: new Date(req.authPublicUser!.expiredAt) }
}

export const setupSocket = (server: HttpServer) => {
  const origins = (process.env.ALLOWED_CORS_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean)

  io = new Server(server, {
    cors: { origin: origins, credentials: true },
    allowRequest: (req, callback) => {
      const origin = req.headers.origin
      callback(null, !origin || origins.includes(origin))
    },
  })

  io.engine.use(cookieParser())

  if (REDIS_ENABLED) {
    io.adapter(createAdapter(createRedisConnection(true) as Redis, createRedisConnection(true) as Redis))
  }

  io.use(async (socket, next) => {
    try {
      const { as, deviceId } = handshakeSchema.parse(socket.handshake.auth)
      const actor = await authenticate(as, (socket.request as unknown as Req).cookies)
      socket.data = { actor, deviceId }
      next()
    } catch {
      next(new Error('UNAUTHORIZED'))
    }
  })

  io.on('connection', (socket) => {
    void onConnection(socket).catch((error) => {
      console.error(error)
      socket.disconnect(true)
    })
  })

  return io
}

// panggil saat logout / sign-out
export const disconnectActor = (type: Actor['type'], id: string) => {
  io?.in(actorKey({ type, id })).disconnectSockets(true)
}

export const closeSocket = () => {
  io?.disconnectSockets(true)
  io?.engine.close()
}

const onConnection = async (socket: Socket) => {
  const { actor, deviceId } = socket.data as { actor: Actor, deviceId: string }

  const ttl = Math.min(actor.expiredAt.getTime() - Date.now(), 2_147_483_647)
  const timer = setTimeout(() => socket.disconnect(true), Math.max(ttl, 0))
  socket.on('disconnect', () => clearTimeout(timer))

  socket.on('chat:join', async (roomId: string, ack?: Ack) => {
    try {
      await assertMember(z.uuid().parse(roomId), actor)
      await socket.join(`chat:${roomId}`)
      ack?.({ ok: true })
    } catch (error) {
      ack?.({
        ok: false,
        message: error instanceof Error ? error.message : 'Failed to join room',
      })
    }
  })

  socket.on('chat:send', async (payload: unknown, ack?: Ack) => {
    try {
      const { roomId, clientMessageId, body } = messageSchema.parse(payload)
      const message = await saveMessage(actor, roomId, clientMessageId, body)
      getIO().to(`chat:${roomId}`).emit('chat:message', message)
      ack?.({ ok: true, data: message })
    } catch (error) {
      ack?.({
        ok: false,
        message: error instanceof Error ? error.message : 'Failed to send message',
      })
    }
  })

  // 1 token aktif per user: putuskan device lain
  const room = actorKey(actor)
  for (const other of await getIO().in(room).fetchSockets()) {
    if (other.data.deviceId !== deviceId) other.disconnect(true)
  }
  await socket.join(room)
}
