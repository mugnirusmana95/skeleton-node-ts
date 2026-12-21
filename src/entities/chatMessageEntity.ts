import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { ChatRoom } from '~/entities/chatRoomEntity'
import { ChatMember } from '~/entities/chatMemberEntity'

@Entity({ name: 'chatMessages', schema: 'notify' })
export class ChatMessage {
  @PrimaryGeneratedColumn('uuid') id!: string
  @Column({ type: 'uuid' }) roomId!: string
  @Column({ type: 'uuid' }) roomMemberId!: string
  @Column({ type: 'varchar' }) clientMessageId!: string
  @Column({ type: 'text' }) body!: string
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date
  @DeleteDateColumn({ type: 'timestamptz' }) deletedAt!: Date | null

  @ManyToOne(
    () => ChatRoom,
    (model) => model.chatMessages,
  )
  @JoinColumn({ name: 'roomId' })
  room!: ChatRoom

  @ManyToOne(
    () => ChatMember,
    (model) => model.chatMessages,
  )
  @JoinColumn({ name: 'roomMemberId' })
  roomMember!: ChatMember
}
