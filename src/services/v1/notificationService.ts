import { getIO } from '~/configs/socket'
import { Notification } from '~/entities/notificationEntity'
import { Actor, ActorType, actorKey } from '~/helpers/actorHelper'
import repository from '~/repositories'

export type NotificationType =
  | 'order.paid'
  | 'order.confirmed'
  | 'order.cancelled'
  | 'order.cooked'
  | 'table.bell'

// panggil SETELAH transaksi commit
export async function notify(
  recipients: { actorType: ActorType; actorId: string }[],
  type: NotificationType,
  data: Record<string, unknown>,
) {
  if (recipients.length === 0) return []

  const rows = await repository.createMany(
    Notification,
    recipients.map((r) => ({
      actorType: r.actorType,
      actorId: r.actorId,
      type,
      data,
      readAt: null,
    })),
  )

  for (const row of rows) {
    getIO()
      .to(actorKey({ type: row.actorType, id: row.actorId }))
      .emit('notification', row)
  }

  return rows
}

// dipanggil saat app dibuka / reconnect, supaya yang terlewat tetap masuk
export function listNotifications(actor: Actor) {
  return repository.get(Notification, {
    where: {
      condition:
        'notification.actorType = :actorType AND notification.actorId = :actorId',
      value: { actorType: actor.type, actorId: actor.id },
    },
    withOrderBy: [{ orderBy: 'notification.createdAt', direction: 'DESC' }],
    withLimit: 50,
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
