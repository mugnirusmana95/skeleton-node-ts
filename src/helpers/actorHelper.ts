import { Unauthorized } from '~/helpers/exceptionHelper'

// 'user' = staff (req.auth), 'public' = pelanggan (req.authPublicUser)
export type ActorType = 'user' | 'public'

export interface Actor {
  type: ActorType
  id: string
  expiredAt: Date
}

export const actorKey = (actor: { type: ActorType; id: string }) =>
  `${actor.type}:${actor.id}`

export const getActorFromReq = (req: Req): Actor => {
  if (req.auth?.userId) {
    return {
      type: 'user',
      id: req.auth.userId,
      expiredAt: new Date(req.auth.expiredAt),
    }
  }

  if (req.authPublicUser?.publicUserId) {
    return {
      type: 'public',
      id: req.authPublicUser.publicUserId,
      expiredAt: new Date(req.authPublicUser.expiredAt),
    }
  }

  throw new Unauthorized('Authentication is required')
}
