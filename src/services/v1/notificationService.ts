import { IsNull } from 'typeorm';
import { AppDataSource } from '~/configs/dataSource';
import { getIO } from '~/configs/socket';
import { Notification } from '~/entities/notificationEntity';
import { Actor, ActorType, actorKey } from '~/helpers/actorHelper';

export type NotificationType =
  | 'order.paid' | 'order.confirmed' | 'order.cancelled' | 'order.cooked' | 'table.bell';

// panggil SETELAH transaksi commit
export async function notify(
  recipients: { actorType: ActorType; actorId: string }[],
  type: NotificationType,
  data: Record<string, unknown>,
) {
  const rows = await AppDataSource.manager.save(
    Notification,
    recipients.map((r) => ({ actorType: r.actorType, actorId: r.actorId, type, data, readAt: null })),
  );
  for (const row of rows) {
    getIO().to(actorKey({ type: row.actorType, id: row.actorId })).emit('notification', row);
  }
}

// dipanggil saat app dibuka / reconnect, supaya yang terlewat tetap masuk
export function listNotifications(actor: Actor) {
  return AppDataSource.manager.find(Notification, {
    where: { actorType: actor.type, actorId: actor.id },
    order: { createdAt: 'DESC' },
    take: 50,
  });
}

export function markAsRead(actor: Actor, id: string) {
  return AppDataSource.manager.update(
    Notification,
    { id, actorType: actor.type, actorId: actor.id, readAt: IsNull() },
    { readAt: new Date() },
  );
}
