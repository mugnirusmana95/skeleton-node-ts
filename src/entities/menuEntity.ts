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
import { TArrayRelationType } from '~/helpers/entityHelper'

import { MenuCategory } from '~/entities/menuCategoryEntity'
import { MenuConfiguration } from '~/entities/menuConfigurationEntity'
import { File } from '~/entities/fileEntity'
import { OrderItem } from '~/entities/orderItemEntity'
import { CartOrderItem } from '~/entities/cartOrderItemEntity'
import { MenuGroupItem } from '~/entities/menuGroupItemEntity'

@Entity({ schema: 'master', name: 'menus' })
export class Menu {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'uuid' })
  categoryId?: string | null

  @Column({ type: 'uuid' })
  fileId?: string

  @Column({ type: 'varchar' })
  name!: string

  @Column({ type: 'varchar' })
  slug!: string

  @Column({ type: 'text' })
  description?: string | null

  @Column({ type: 'integer' })
  basePrice?: number

  @Column({ type: 'integer' })
  realPrice?: number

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
    () => MenuCategory,
    (model) => model.menus
  )
  @JoinColumn({ name: 'categoryId' })
  menuCategory?: MenuCategory

  @OneToOne(
    () => File,
    (model) => model.menu
  )
  @JoinColumn({ name: 'fileId' })
  file?: File

  @OneToMany(
    () => MenuConfiguration,
    (model) => model.menu
  )
  menuConfigurations: MenuConfiguration[]

  @OneToMany(
    () => OrderItem,
    (model) => model.menu
  )
  orderItems: OrderItem[]

  @OneToMany(
    () => CartOrderItem,
    (model) => model.menu
  )
  cartOrderItems: CartOrderItem[]

  @OneToMany(
    () => MenuGroupItem,
    (model) => model.menu
  )
  menuGroupItems: MenuGroupItem[]

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  static filterList(
    query: SelectQueryBuilder<Menu>,
    params: TParsedParams,
    customRelation?: TArrayRelationType
  ): SelectQueryBuilder<Menu> {
    const { statusDelete, search, menuCategoryId, isActive, orderBy } = params

    if (customRelation && customRelation.length > 0) {
      for (const item of customRelation) {
        query.leftJoinAndSelect(item.relation, item.alias)
      }
    } else {
      query
        .leftJoinAndSelect('menu.menuCategory', 'menuCategory')
        .leftJoinAndSelect('menu.file', 'file')
        .leftJoinAndSelect('menu.menuConfigurations', 'menuConfigurations')
    }

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()

      if (customRelation && customRelation.length > 0) {
        for (const item of customRelation) {
          query.addSelect(`${item.alias}.deletedAt`)
        }
      } else {
        query
          .addSelect('menu.deletedAt')
          .addSelect('menuCategory.deletedAt')
          .addSelect('file.deletedAt')
          .addSelect('menuConfigurations.deletedAt')
      }
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('menu.deletedAt IS NOT NULL')
    }

    if (search) {
      query.andWhere(`menu.name ILIKE :search`, { search: `%${search}%` })
    }

    if (menuCategoryId) {
      query.andWhere(`menu.categoryId = :menuCategoryId`, { menuCategoryId })
    }

    if (isActive !== undefined) {
      query.andWhere(`menu.isActive = :isActive`, { isActive })
    }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          name: 'menu.name',
          categoryName: 'menuCategory.name',
          basePrice: 'menu.basePrice',
          realPrice: 'menu.realPrice',
          createdAt: 'menu.createdAt',
          updatedAt: 'menu.updatedAt',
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
      query.addOrderBy('menu.updatedAt', 'DESC')
    }

    const joinedAliases = new Set(query.expressionMap.aliases.map((a) => a.name))
    if (joinedAliases.has('menuConfigurations')) {
      query.addOrderBy('menuConfigurations.sequence', 'ASC')
    }
    if (joinedAliases.has('menuMetaOptions')) {
      query.addOrderBy('menuMetaOptions.sequence', 'ASC')
    }

    return query
  }
}