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

import { MenuMeta } from '~/entities/menuMetaEntity'
import { OrderItemOption } from '~/entities/orderItemOptionEntity'
import { CartOrderItemOption } from '~/entities/cartOrderItemOptionEntity'

@Entity({ schema: 'master', name: 'menuMetaOptions' })
export class MenuMetaOption {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'uuid' })
  menuMetaId: string | null

  @Column({ type: 'varchar' })
  name!: string

  @Column({ type: 'integer' })
  additionalPrice: number

  @Column({ type: 'integer' })
  sequence: number

  @Column({ type: 'boolean' })
  isActive!: boolean

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @ManyToOne(
    () => MenuMeta,
    (model) => model.menuMetaOptions
  )
  @JoinColumn({ name: 'menuMetaId' })
  menuMeta?: MenuMeta

  @OneToMany(
    () => OrderItemOption,
    (model) => model.orderItem
  )
  orderItemOptions: OrderItemOption[]

  @OneToMany(
    () => CartOrderItemOption,
    (model) => model.menuMetaOption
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

  static filterList(
    query: SelectQueryBuilder<MenuMetaOption>,
    params: TParsedParams
  ): SelectQueryBuilder<MenuMetaOption> {
    const { statusDelete, search, orderBy, isActive } = params

    query.leftJoinAndSelect('menuMetaOption.menuMeta', 'menuMeta')

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('menuMetaOption.deletedAt')
        .addSelect('menuMeta.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('menuMetaOption.deletedAt IS NOT NULL')
    }

    if (search) {
      query.andWhere(`menuMetaOption.name ILIKE :search`, { search: `%${search}%` })
    }

    if (isActive !== undefined) {
      query.andWhere(`menuMetaOption.isActive = :isActive`, { isActive })
    }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          name: 'menuMetaOption.name',
          menuMetaName: 'menuMeta.name',
          menuMetaId: 'menuMetaOption.menuMetaId',
          additionalPrice: 'menuMetaOption.additionalPrice',
          sequence: 'menuMetaOption.sequence',
          createdAt: 'menuMetaOption.createdAt',
          updatedAt: 'menuMetaOption.updatedAt',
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
      query.addOrderBy('menuMetaOption.updatedAt', 'DESC')
    }

    return query
  }
}