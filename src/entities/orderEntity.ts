import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  AfterLoad,
  SelectQueryBuilder,
  ManyToOne,
  OneToOne,
  OneToMany,
  JoinColumn
} from 'typeorm'

import { EStatusDelete, TParsedParams } from '~/helpers/paramHelper'

import { Table } from '~/entities/tableEntity'
import { PublicUser } from '~/entities/publicUserEntity'
import { OrderItem } from '~/entities/orderItemEntity'

export enum EStatusOrder {
  ACTIVE = 1,
  COMPLETED = 2,
  CANCELED = 3
}

@Entity({ schema: 'sales', name: 'orders' })
export class Order {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'varchar' })
  orderNumber?: string

  @Column({ type: 'uuid' })
  tableId?: string

  @Column({ type: 'uuid' })
  publicUserId?: string

  @Column({ type: 'varchar' })
  publicUserName!: string

  @Column({ type: 'integer' })
  status?: EStatusOrder

  @Column({ type: 'text' })
  note?: string

  @Column({ type: 'timestamp' })
  confirmedAt?: Date

  @Column({ type: 'timestamp' })
  completedAt?: Date

  @Column({ type: 'timestamp' })
  cancelledAt?: Date

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @ManyToOne(
    () => Table,
    (model) => model.orders
  )
  @JoinColumn({ name: 'tableId' })
  table!: Table

  @ManyToOne(
    () => PublicUser,
    (model) => model.orders
  )
  @JoinColumn({ name: 'publicUserId' })
  publicUser!: PublicUser

  @OneToMany(
    () => OrderItem,
    (model) => model.order
  )
  orderItems: OrderItem[]

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  static filterList(
    query: SelectQueryBuilder<Order>,
    params: TParsedParams
  ): SelectQueryBuilder<Order> {
    const { statusDelete, search, orderBy } = params

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('order.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('order.deletedAt IS NOT NULL')
    }

    if (search) {
      query.andWhere(`order.orderNumber ILIKE :search`, { search: `%${search}%` })
    }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          orderNumber: 'order.orderNumber',
          status: 'order.status',
          createdAt: 'order.createdAt',
          updatedAt: 'order.updatedAt',
        }

        const column = columnMap[item.column]

        if (column) {
          query.addOrderBy(
            column,
            item.direction.toUpperCase() as 'ASC' | 'DESC',
          )
        }
      }
    } else {
      query.addOrderBy('order.updatedAt', 'DESC')
    }

    return query
  }
}