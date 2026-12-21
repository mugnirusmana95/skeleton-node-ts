// 'user' = staff (req.auth), 'public' = pelanggan (req.authPublicUser)
export type ActorType = 'user' | 'public'

export interface Actor {
  type: ActorType
  id: string
  expiredAt: Date
}

export const actorKey = (actor: { type: ActorType, id: string }) => `${actor.type}:${actor.id}`
