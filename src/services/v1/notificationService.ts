import { emitToRoom } from '~/configs/socket'
import { Notification } from '~/entities/notificationEntity'
import { EUserStatusEntity, User } from '~/entities/userEntity'
import { Actor, ActorType, actorKey } from '~/helpers/actorHelper'
import repository from '~/repositories'

export type NotificationType =
  | 'order.paid'
  | 'order.confirmed'
  | 'order.cooking'
  | 'order.cooked'
  | 'order.delivering'
  | 'order.served'
  | 'order.completed'
  | 'order.request_cancelled'
  | 'order.cancelled'
  | 'table.bell'

export const getStaffRecipientsByRoles = async (
  roleCodes: string[],
): Promise<{ actorType: ActorType; actorId: string }[]> => {
  if (roleCodes.length === 0) return []

  const users = await repository.get(User, {
    where: {
      condition: 'user.status = :status AND role.code IN (:...roleCodes)',
      value: { status: EUserStatusEntity.ACTIVE, roleCodes },
    },
    withRelation: [{ relation: 'user.role', alias: 'role' }],
    withSelect: ['user.id'],
  })

  return users.map((user) => ({
    actorType: 'user' as const,
    actorId: user.id,
  }))
}

// panggil SETELAH transaksi commit
export async function notify(
  recipients: { actorType: ActorType; actorId: string }[],
  type: NotificationType,
  data: Record<string, unknown>,
) {
  if (recipients.length === 0) return []

  const uniqueRecipients = Array.from(
    new Map(
      recipients.map((r) => [`${r.actorType}:${r.actorId}`, r]),
    ).values(),
  )

  const rows = await repository.createMany(
    Notification,
    uniqueRecipients.map((r) => ({
      actorType: r.actorType,
      actorId: r.actorId,
      type,
      data,
      readAt: null,
    })),
  )

  for (const row of rows) {
    emitToRoom(
      actorKey({ type: row.actorType, id: row.actorId }),
      'notification',
      row,
    )
  }

  return rows
}

// dipanggil saat app dibuka / reconnect, supaya yang terlewat tetap masuk
export function listNotifications(actor: Actor, before?: Date) {
  return repository.get(Notification, {
    where: {
      condition: before
        ? 'notification.actorType = :actorType AND notification.actorId = :actorId AND notification.createdAt < :before'
        : 'notification.actorType = :actorType AND notification.actorId = :actorId',
      value: before
        ? { actorType: actor.type, actorId: actor.id, before }
        : { actorType: actor.type, actorId: actor.id },
    },
    withOrderBy: [{ orderBy: 'notification.createdAt', direction: 'DESC' }],
    withLimit: 50,
  })
}

export function countUnread(actor: Actor) {
  return repository.count(Notification, {
    where: {
      condition:
        'notification.actorType = :actorType AND notification.actorId = :actorId AND notification.readAt IS NULL',
      value: { actorType: actor.type, actorId: actor.id },
    },
  })
}

export function markAsRead(actor: Actor, id: string) {
  return repository.update(
    Notification,
    {
      where: {
        condition:
          'notification.id = :id AND notification.actorType = :actorType AND notification.actorId = :actorId AND notification.readAt IS NULL',
        value: { id, actorType: actor.type, actorId: actor.id },
      },
    },
    { readAt: new Date() },
  )
}

export function markAllAsRead(actor: Actor) {
  return repository.update(
    Notification,
    {
      where: {
        condition:
          'notification.actorType = :actorType AND notification.actorId = :actorId AND notification.readAt IS NULL',
        value: { actorType: actor.type, actorId: actor.id },
      },
    },
    { readAt: new Date() },
  )
}
