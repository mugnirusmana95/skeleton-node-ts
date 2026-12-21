import { EntityManager, LessThan } from 'typeorm';
import { AppDataSource } from '~/configs/dataSource';
import { ChatMember } from '~/entities/chatMemberEntity';
import { ChatMessage } from '~/entities/chatMessageEntity';
import { ChatRoom } from '~/entities/chatRoomEntity';
import { Actor, ActorType } from '~/helpers/actorHelper';

export const RoomStatus = { inactive: 1, active: 2, closed: 3 } as const;

type Member = { actorType: ActorType; actorId: string; actorName: string; role: string };

// panggil di dalam transaksi pembuatan order
export async function createOrderRoom(trx: EntityManager, orderId: string, members: Member[]) {
  const room = await trx.save(ChatRoom, { orderId, status: RoomStatus.active });
  await trx.save(ChatMember, members.map((m) => ({ ...m, roomId: room.id })));
  return room;
}

// untuk staff yang masuk belakangan; anggota yang pernah dihapus di-restore
export async function addMember(trx: EntityManager, roomId: string, member: Member) {
  const { actorType, actorId } = member;
  const old = await trx.findOne(ChatMember, {
    where: { roomId, actorType, actorId }, withDeleted: true,
  });
  return trx.save(ChatMember, { ...old, ...member, roomId, deletedAt: null });
}

export async function assertMember(roomId: string, actor: Actor) {
  const member = await AppDataSource.manager.findOneBy(ChatMember, {
    roomId, actorType: actor.type, actorId: actor.id,
  });
  if (!member) throw new Error('FORBIDDEN');
  return member;
}

export async function saveMessage(actor: Actor, roomId: string, clientMessageId: string, body: string) {
  const member = await assertMember(roomId, actor);
  const room = await AppDataSource.manager.findOneBy(ChatRoom, { id: roomId });
  if (room?.status !== RoomStatus.active) throw new Error('ROOM_NOT_ACTIVE');

  const key = { roomId, roomMemberId: member.id, clientMessageId };
  const existing = await AppDataSource.manager.findOneBy(ChatMessage, key);
  if (existing) return existing;
  return AppDataSource.manager.save(ChatMessage, { ...key, body });
}

// nama & role pengirim: cocokkan message.roomMemberId dengan id di sini
export async function listMembers(actor: Actor, roomId: string) {
  await assertMember(roomId, actor);
  return AppDataSource.manager.find(ChatMember, {
    where: { roomId },
    select: { id: true, actorName: true, role: true },
    withDeleted: true,
  });
}

export async function listMessages(actor: Actor, roomId: string, before?: Date) {
  await assertMember(roomId, actor);
  return AppDataSource.manager.find(ChatMessage, {
    where: { roomId, ...(before && { createdAt: LessThan(before) }) },
    order: { createdAt: 'DESC' },
    take: 30,
  });
}
