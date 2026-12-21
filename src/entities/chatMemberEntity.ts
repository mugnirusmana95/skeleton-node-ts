import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { ChatRoom } from '~/entities/chatRoomEntity'
import { ChatMessage } from '~/entities/chatMessageEntity'

@Entity({ name: 'chatMembers', schema: 'notify' })
export class ChatMember {
  @PrimaryGeneratedColumn('uuid') id!: string
  @Column({ type: 'uuid' }) roomId!: string
  @Column({ type: 'varchar', length: 10 }) actorType!: 'user' | 'public'
  @Column({ type: 'uuid' }) actorId!: string
  @Column({ type: 'varchar' }) actorName!: string
  @Column({ type: 'varchar' }) role!: string
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date
  @DeleteDateColumn({ type: 'timestamptz' }) deletedAt!: Date | null

  @ManyToOne(
    () => ChatRoom,
    (model) => model.chatMembers,
  )
  @JoinColumn({ name: 'roomId' })
  room!: ChatRoom

  @OneToMany(
    () => ChatMessage,
    (model) => model.roomMember,
  )
  chatMessages!: ChatMessage[]
}
