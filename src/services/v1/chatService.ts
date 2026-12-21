import { EntityManager } from 'typeorm'

import { BadRequest, Forbidden } from '~/helpers/exceptionHelper'
import { Actor, ActorType } from '~/helpers/actorHelper'
import repository from '~/repositories'
import { ChatMember } from '~/entities/chatMemberEntity'
import { ChatMessage } from '~/entities/chatMessageEntity'
import { ChatRoom } from '~/entities/chatRoomEntity'

export const RoomStatus = { inactive: 1, active: 2, closed: 3 } as const

type Member = {
  actorType: ActorType
  actorId: string
  actorName: string
  role: string
}

// panggil di dalam transaksi pembuatan order
export async function createOrderRoom(
  trx: EntityManager,
  orderId: string,
  members: Member[],
) {
  const room = await repository.create(
    ChatRoom,
    { orderId, status: RoomStatus.active },
    trx,
  )

  if (members.length > 0) {
    await repository.createMany(
      ChatMember,
      members.map((m) => ({ ...m, roomId: room.id })),
      trx,
    )
  }

  return room
}

// untuk staff yang masuk belakangan; anggota yang pernah dihapus di-restore
export async function addMember(
  trx: EntityManager,
  roomId: string,
  member: Member,
) {
  const { actorType, actorId } = member
  const old = await repository.find(
    ChatMember,
    {
      where: {
        condition:
          'chatMember.roomId = :roomId AND chatMember.actorType = :actorType AND chatMember.actorId = :actorId',
        value: { roomId, actorType, actorId },
      },
      withDeleted: true,
    },
    trx,
  )

  if (old) {
    await repository.updateBy(
      ChatMember,
      { field: 'id', value: old.id },
      { ...member, roomId, deletedAt: null },
      trx,
    )

    return repository.findBy(
      ChatMember,
      { field: 'id', value: old.id },
      trx,
    )
  }

  return repository.create(
    ChatMember,
    { ...member, roomId, deletedAt: null },
    trx,
  )
}

export async function assertMember(roomId: string, actor: Actor) {
  const member = await repository.find(ChatMember, {
    where: {
      condition:
        'chatMember.roomId = :roomId AND chatMember.actorType = :actorType AND chatMember.actorId = :actorId',
      value: { roomId, actorType: actor.type, actorId: actor.id },
    },
  })

  if (!member) throw new Forbidden('FORBIDDEN')
  return member
}

export async function saveMessage(
  actor: Actor,
  roomId: string,
  clientMessageId: string,
  body: string,
) {
  const member = await assertMember(roomId, actor)
  const room = await repository.findBy(ChatRoom, {
    field: 'id',
    value: roomId,
  })
  if (room?.status !== RoomStatus.active) throw new BadRequest('ROOM_NOT_ACTIVE')

  const key = { roomId, roomMemberId: member.id, clientMessageId }
  const existing = await repository.find(ChatMessage, {
    where: {
      condition:
        'chatMessage.roomId = :roomId AND chatMessage.roomMemberId = :roomMemberId AND chatMessage.clientMessageId = :clientMessageId',
      value: key,
    },
  })
  if (existing) return existing

  return repository.create(ChatMessage, { ...key, body })
}

// nama & role pengirim: cocokkan message.roomMemberId dengan id di sini
export async function listMembers(actor: Actor, roomId: string) {
  await assertMember(roomId, actor)
  return repository.getBy(ChatMember, {
    field: 'roomId',
    value: roomId,
    withSelect: ['chatMember.id', 'chatMember.actorName', 'chatMember.role'],
    withDeleted: true,
  })
}

export async function listMessages(actor: Actor, roomId: string, before?: Date) {
  await assertMember(roomId, actor)
  return repository.get(ChatMessage, {
    where: {
      condition: before
        ? 'chatMessage.roomId = :roomId AND chatMessage.createdAt < :before'
        : 'chatMessage.roomId = :roomId',
      value: before ? { roomId, before } : { roomId },
    },
    withOrderBy: [{ orderBy: 'chatMessage.createdAt', direction: 'DESC' }],
    withLimit: 30,
  })
}
