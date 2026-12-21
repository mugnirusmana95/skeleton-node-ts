import { EntityManager } from 'typeorm'

import { AppDataSource } from '~/configs/dataSource'
import { emitToRoom } from '~/configs/socket'
import { ChatMember } from '~/entities/chatMemberEntity'
import { ChatMessage } from '~/entities/chatMessageEntity'
import { ChatRoom } from '~/entities/chatRoomEntity'
import { User } from '~/entities/userEntity'
import { Actor, ActorType } from '~/helpers/actorHelper'
import { BadRequest, Forbidden, NotFound } from '~/helpers/exceptionHelper'
import repository from '~/repositories'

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

export async function closeOrderRoom(trx: EntityManager, orderId: string) {
  return repository.updateBy(
    ChatRoom,
    { field: 'orderId', value: orderId },
    { status: RoomStatus.closed },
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
  if (!room) throw new NotFound('Room not found')
  if (room.status !== RoomStatus.active) throw new BadRequest('ROOM_NOT_ACTIVE')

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

export async function sendMessage(
  actor: Actor,
  roomId: string,
  clientMessageId: string,
  body: string,
) {
  const message = await saveMessage(actor, roomId, clientMessageId, body)
  emitToRoom(`chat:${roomId}`, 'chat:message', message)
  return message
}

// nama & role pengirim: cocokkan message.roomMemberId dengan id di sini
export async function listMembers(actor: Actor, roomId: string) {
  await assertMember(roomId, actor)
  return repository.getBy(ChatMember, {
    field: 'roomId',
    value: roomId,
    withSelect: [
      'chatMember.id',
      'chatMember.actorType',
      'chatMember.actorId',
      'chatMember.actorName',
      'chatMember.role',
    ],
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

export async function listRooms(actor: Actor) {
  if (actor.type === 'public') {
    const memberships = await repository.get(ChatMember, {
      where: {
        condition:
          'chatMember.actorType = :actorType AND chatMember.actorId = :actorId',
        value: { actorType: actor.type, actorId: actor.id },
      },
      withRelation: [
        { relation: 'chatMember.room', alias: 'room' },
        { relation: 'room.order', alias: 'order' },
        { relation: 'order.table', alias: 'table' },
        { relation: 'room.chatMembers', alias: 'chatMembers' },
      ],
      withOrderBy: [{ orderBy: 'room.updatedAt', direction: 'DESC' }],
    })

    return memberships.flatMap((m) => (m.room ? [m.room] : []))
  }

  const rooms = await repository.get(ChatRoom, {
    where: {
      condition:
        'chatRoom.status = :activeStatus OR EXISTS (SELECT 1 FROM "notify"."chatMembers" cm WHERE cm."roomId" = "chatRoom"."id" AND cm."actorType" = :actorType AND cm."actorId" = :actorId AND cm."deletedAt" IS NULL)',
      value: {
        activeStatus: RoomStatus.active,
        actorType: actor.type,
        actorId: actor.id,
      },
    },
    withRelation: [
      { relation: 'chatRoom.order', alias: 'order' },
      { relation: 'order.table', alias: 'table' },
      { relation: 'chatRoom.chatMembers', alias: 'chatMembers' },
    ],
    withOrderBy: [{ orderBy: 'chatRoom.updatedAt', direction: 'DESC' }],
  })

  return rooms.map((room) => ({
    ...room,
    isJoined: (room.chatMembers ?? []).some(
      (m) => m.actorType === actor.type && m.actorId === actor.id,
    ),
  }))
}

export async function getRoomByOrderId(actor: Actor, orderId: string) {
  const room = await repository.findBy(ChatRoom, {
    field: 'orderId',
    value: orderId,
    withRelation: [
      { relation: 'chatRoom.order', alias: 'order' },
      { relation: 'order.table', alias: 'table' },
      { relation: 'chatRoom.chatMembers', alias: 'chatMembers' },
    ],
  })

  if (!room) throw new NotFound('Chat room not found')

  if (actor.type === 'public') {
    await assertMember(room.id, actor)
  }

  return {
    ...room,
    isJoined: (room.chatMembers ?? []).some(
      (m) => m.actorType === actor.type && m.actorId === actor.id,
    ),
  }
}

export async function joinRoomAsStaff(actor: Actor, roomId: string) {
  if (actor.type !== 'user') {
    throw new Forbidden('Only staff can join order chat room')
  }

  return AppDataSource.transaction(async (trx) => {
    const room = await repository.findBy(
      ChatRoom,
      { field: 'id', value: roomId },
      trx,
    )
    if (!room) throw new NotFound('Chat room not found')
    if (room.status !== RoomStatus.active) {
      throw new BadRequest('ROOM_NOT_ACTIVE')
    }

    const user = await repository.findBy(
      User,
      {
        field: 'id',
        value: actor.id,
        withRelation: [
          { relation: 'user.profile', alias: 'profile' },
          { relation: 'user.role', alias: 'role' },
        ],
      },
      trx,
    )
    if (!user) throw new NotFound('Staff user not found')

    const actorName =
      user.profile?.fullName?.trim() ||
      user.profile?.firstName?.trim() ||
      user.email

    const member = await addMember(trx, room.id, {
      actorType: 'user',
      actorId: user.id,
      actorName,
      role: user.role?.code || 'staff',
    })

    return { room, member }
  })
}
