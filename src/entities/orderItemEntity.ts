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

import { Order } from '~/entities/orderEntity'
import { Menu } from '~/entities/menuEntity'
import { OrderItemStatusHistory } from '~/entities/orderItemStatusHistoryEntity'
import { OrderItemOption } from '~/entities/orderItemOptionEntity'

export enum EStatusOrderItem {
  ORDERED = 1, //user add to cart
  PAID = 2, //user send menu to chef
  CONFIRMED = 3, //chef confirm menu
  COOKING = 4, //chef cooking menu
  FINISH_COOKING = 5, //menu cooked
  DELIVERING = 6, //menu delivering to table
  SERVED = 7, //menu delivered on table
  COMPLETED = 8, //menu completed
  REQUEST_CANCELLED = 9, //user request cancelled menu
  CANCELLED = 10 //menu cancelled
}

export enum EServingTypeOrderItem {
  DINEIN = 1,
  TAKEAWAY = 2
}

@Entity({ schema: 'sales', name: 'orderItems' })
export class OrderItem {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'uuid' })
  orderId!: string

  @Column({ type: 'uuid' })
  menuId!: string

  @Column({ type: 'varchar' })
  menuName!: string

  @Column({ type: 'integer' })
  basePrice!: number

  @Column({ type: 'integer' })
  realPrice!: number

  @Column({ type: 'integer' })
  servingType!: EServingTypeOrderItem

  @Column({ type: 'integer' })
  qty!: number

  @Column({ type: 'integer' })
  status!: EStatusOrderItem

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
    () => Order,
    (model) => model.orderItems
  )
  @JoinColumn({ name: 'orderId' })
  order!: Order

  @ManyToOne(
    () => Menu,
    (model) => model.orderItems
  )
  @JoinColumn({ name: 'menuId' })
  menu!: Menu

  @OneToMany(
    () => OrderItemStatusHistory,
    (model) => model.orderItem
  )
  orderItemStatusHistories: OrderItemStatusHistory[]

  @OneToMany(
    () => OrderItemOption,
    (model) => model.orderItem
  )
  orderItemOptions: OrderItemOption[]

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  static filterList(
    query: SelectQueryBuilder<OrderItem>,
    params: TParsedParams
  ): SelectQueryBuilder<OrderItem> {
    const { statusDelete, search, orderBy } = params

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('orderItem.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('orderItem.deletedAt IS NOT NULL')
    }

    // if (search) {
    //   query.andWhere(`orderItem.orderNumber ILIKE :search`, { search: `%${search}%` })
    // }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          status: 'orderItem.status',
          createdAt: 'orderItem.createdAt',
          updatedAt: 'orderItem.updatedAt',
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
      query.addOrderBy('orderItem.updatedAt', 'DESC')
    }

    return query
  }
}