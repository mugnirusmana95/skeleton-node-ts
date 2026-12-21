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

import { OrderItem } from '~/entities/orderItemEntity'
import { MenuMeta } from '~/entities/menuMetaEntity'
import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'

@Entity({ schema: 'sales', name: 'orderItemOptions' })
export class OrderItemOption {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'uuid' })
  orderItemId?: string

  @Column({ type: 'uuid' })
  menuMetaId?: string

  @Column({ type: 'uuid' })
  menuMetaOptionId?: string

  @Column({ type: 'varchar' })
  metaName!: string

  @Column({ type: 'varchar' })
  optionName: string

  @Column({ type: 'integer' })
  additionalPrice: number

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @ManyToOne(
    () => OrderItem,
    (model) => model.orderItemOptions
  )
  @JoinColumn({ name: 'orderItemId' })
  orderItem!: OrderItem

  @ManyToOne(
    () => MenuMeta,
    (model) => model.orderItemOptions
  )
  @JoinColumn({ name: 'menuMetaId' })
  menuMeta!: MenuMeta

  @ManyToOne(
    () => MenuMetaOption,
    (model) => model.orderItemOptions
  )
  @JoinColumn({ name: 'menuMetaOptionId' })
  menuMetaOption!: MenuMetaOption

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  static filterList(
    query: SelectQueryBuilder<OrderItemOption>,
    params: TParsedParams
  ): SelectQueryBuilder<OrderItemOption> {
    const { statusDelete, search, orderBy } = params

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('orderItemOption.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('orderItemOption.deletedAt IS NOT NULL')
    }

    // if (search) {
    //   query.andWhere(`orderItemOption.orderNumber ILIKE :search`, { search: `%${search}%` })
    // }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          createdAt: 'orderItemOption.createdAt',
          updatedAt: 'orderItemOption.updatedAt',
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
      query.addOrderBy('orderItemOption.updatedAt', 'DESC')
    }

    return query
  }
}