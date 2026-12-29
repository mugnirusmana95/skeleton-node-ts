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

import { OrderItem, EStatusOrderItem } from '~/entities/orderItemEntity'

@Entity({ schema: 'sales', name: 'orderItemStatusHistories' })
export class OrderItemStatusHistory {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'uuid' })
  orderItemId?: string

  @Column({ type: 'integer' })
  status!: EStatusOrderItem

  statusText: string

  @Column({ type: 'uuid' })
  updatedBy?: string

  @Column({ type: 'varchar' })
  updatedByName!: string

  @Column({ type: 'varchar' })
  updatedByRoleName!: string

  @Column({ type: 'text' })
  note?: string

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @ManyToOne(
    () => OrderItem,
    (model) => model.orderItemStatusHistories
  )
  @JoinColumn({ name: 'orderItemId' })
  orderItem!: OrderItem

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  @AfterLoad()
  computeStatusText() {
    this.statusText = EStatusOrderItem[this.status] || 'UNKNOWN'
  }

  static filterList(
    query: SelectQueryBuilder<OrderItemStatusHistory>,
    params: TParsedParams
  ): SelectQueryBuilder<OrderItemStatusHistory> {
    const { statusDelete, search, orderBy } = params

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('orderItemStatusHistory.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('orderItemStatusHistory.deletedAt IS NOT NULL')
    }

    // if (search) {
    //   query.andWhere(`orderItemStatusHistory.orderNumber ILIKE :search`, { search: `%${search}%` })
    // }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          status: 'orderItemStatusHistory.status',
          createdAt: 'orderItemStatusHistory.createdAt',
          updatedAt: 'orderItemStatusHistory.updatedAt',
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
      query.addOrderBy('orderItemStatusHistory.updatedAt', 'DESC')
    }

    return query
  }
}