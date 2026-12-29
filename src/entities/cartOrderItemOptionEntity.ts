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

import { CartOrderItem } from '~/entities/cartOrderItemEntity'
import { MenuMeta } from '~/entities/menuMetaEntity'
import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'

@Entity({ schema: 'sales', name: 'cartCartOrderItemOptions' })
export class CartOrderItemOption {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'uuid' })
  cartOrderItemId?: string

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
    () => CartOrderItem,
    (model) => model.cartOrderItemOptions
  )
  @JoinColumn({ name: 'cartOrderItemId' })
  cartOrderItem!: CartOrderItem

  @ManyToOne(
    () => MenuMeta,
    (model) => model.cartOrderItemOptions
  )
  @JoinColumn({ name: 'menuMetaId' })
  menuMeta!: MenuMeta

  @ManyToOne(
    () => MenuMetaOption,
    (model) => model.cartOrderItemOptions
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
    query: SelectQueryBuilder<CartOrderItemOption>,
    params: TParsedParams
  ): SelectQueryBuilder<CartOrderItemOption> {
    const { statusDelete, search, orderBy } = params

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('cartOrderItemOption.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('cartOrderItemOption.deletedAt IS NOT NULL')
    }

    // if (search) {
    //   query.andWhere(`cartOrderItemOption.orderNumber ILIKE :search`, { search: `%${search}%` })
    // }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          createdAt: 'cartOrderItemOption.createdAt',
          updatedAt: 'cartOrderItemOption.updatedAt',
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
      query.addOrderBy('cartOrderItemOption.updatedAt', 'DESC')
    }

    return query
  }
}