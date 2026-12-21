import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { Order } from '~/entities/orderEntity'
import { ChatMember } from '~/entities/chatMemberEntity'
import { ChatMessage } from '~/entities/chatMessageEntity'

@Entity({ name: 'chatRooms', schema: 'notify' })
export class ChatRoom {
  @PrimaryGeneratedColumn('uuid') id!: string
  @Column({ type: 'uuid' }) orderId!: string
  @Column({ type: 'integer' }) status!: number // 1 inactive, 2 active, 3 closed
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date
  @DeleteDateColumn({ type: 'timestamptz' }) deletedAt!: Date | null

  @OneToOne(
    () => Order,
    (model) => model.chatRoom,
  )
  @JoinColumn({ name: 'orderId' })
  order!: Order

  @OneToMany(
    () => ChatMember,
    (model) => model.room,
  )
  chatMembers!: ChatMember[]

  @OneToMany(
    () => ChatMessage,
    (model) => model.room,
  )
  chatMessages!: ChatMessage[]
}
