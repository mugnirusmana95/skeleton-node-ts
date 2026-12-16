import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  AfterLoad,
  SelectQueryBuilder,
  OneToMany,
} from 'typeorm'

import { EStatusDelete, TParsedParams } from '~/helpers/paramHelper'

import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'
import { MenuMetaAssignment } from '~/entities/menuMetaAssignmentEntity'
import { OrderItemOption } from '~/entities/orderItemOptionEntity'

@Entity({ schema: 'master', name: 'menuMetas' })
export class MenuMeta {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'varchar' })
  name!: string

  @Column({ type: 'boolean' })
  isActive!: boolean

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @OneToMany(
    () => MenuMetaOption,
    (model) => model.menuMeta
  )
  menuMetaOptions?: MenuMetaOption[]

  @OneToMany(
    () => MenuMetaAssignment,
    (model) => model.menuMeta
  )
  menuMetaAssignments: MenuMetaAssignment[]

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
    query: SelectQueryBuilder<MenuMeta>,
    params: TParsedParams
  ): SelectQueryBuilder<MenuMeta> {
    const { statusDelete, search, isActive, orderBy } = params

    query
      .leftJoinAndSelect('menuMeta.menuMetaOptions', 'menuMetaOptions')

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('menuMeta.deletedAt')
        .addSelect('menuMetaOptions.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('menuMeta.deletedAt IS NOT NULL')
    }

    if (search) {
      query.andWhere(`menuMeta.name ILIKE :search`, { search: `%${search}%` })
    }

    if (isActive !== undefined) {
      query.andWhere(`menuMeta.isActive = :isActive`, { isActive })
    }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          name: 'menuMeta.name',
          createdAt: 'menuMeta.createdAt',
          updatedAt: 'menuMeta.updatedAt',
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
      query.addOrderBy('menuMeta.updatedAt', 'DESC')
    }

    query.addOrderBy('menuMetaOptions.createdAt', 'ASC')

    return query
  }
}