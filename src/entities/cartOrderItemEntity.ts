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
  OneToMany,
  JoinColumn
} from 'typeorm'

import { EStatusDelete, TParsedParams } from '~/helpers/paramHelper'

import { Menu } from '~/entities/menuEntity'
import { PublicUser } from '~/entities/publicUserEntity'
import { User } from '~/entities/userEntity'
import { EServingTypeOrderItem } from '~/entities/orderItemEntity'
import { CartOrderItemOption } from '~/entities/cartOrderItemOptionEntity'

export enum EStatusCartOrderItem {
  CART = 1,
  PAID = 2,
}

@Entity({ schema: 'sales', name: 'cartOrderItems' })
export class CartOrderItem {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'uuid' })
  publicUserId?: string | null

  @Column({ type: 'uuid' })
  userId?: string | null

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
  status!: EStatusCartOrderItem

  statusText!: string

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
    () => PublicUser,
    (model) => model.cartOrderItems
  )
  @JoinColumn({ name: 'publicUserId' })
  publicUser?: PublicUser

  @ManyToOne(
    () => User,
    (model) => model.cartOrderItems
  )
  @JoinColumn({ name: 'userId' })
  user?: User

  @ManyToOne(
    () => Menu,
    (model) => model.cartOrderItems
  )
  @JoinColumn({ name: 'menuId' })
  menu!: Menu

  @OneToMany(
    () => CartOrderItemOption,
    (model) => model.cartOrderItem
  )
  cartOrderItemOptions: CartOrderItemOption[]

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
    this.statusText = EStatusCartOrderItem[this.status] || 'UNKNOWN'
  }

  static filterList(
    query: SelectQueryBuilder<CartOrderItem>,
    params: TParsedParams
  ): SelectQueryBuilder<CartOrderItem> {
    const { statusDelete, search, orderBy } = params

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('cartOrderItem.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('cartOrderItem.deletedAt IS NOT NULL')
    }

    // if (search) {
    //   query.andWhere(`cartOrderItem.orderNumber ILIKE :search`, { search: `%${search}%` })
    // }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          status: 'cartOrderItem.status',
          createdAt: 'cartOrderItem.createdAt',
          updatedAt: 'cartOrderItem.updatedAt',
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
      query.addOrderBy('cartOrderItem.updatedAt', 'DESC')
    }

    return query
  }
}