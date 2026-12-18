import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  AfterLoad,
  OneToMany,
  ManyToOne,
  OneToOne,
  JoinColumn,
  SelectQueryBuilder
} from 'typeorm'

import { EStatusDelete, TOrderDirectionType, TParsedParams } from '~/helpers/paramHelper'
import { MenuGroup } from '~/entities/menuGroupEntity'
import { Menu } from '~/entities/menuEntity'

@Entity({ schema: 'master', name: 'menuGroupItems' })
export class MenuGroupItem {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'varchar' })
  title?: string | null

  @Column({ type: 'varchar' })
  subtitle?: string | null

  @Column({ type: 'uuid' })
  fileId?: string | null

  @Column({ type: 'text' })
  note?: string | null

  @Column({ type: 'text' })
  customStyle?: string | null

  @Column({ type: 'boolean' })
  isShow!: boolean

  @Column({ type: 'timestamp' })
  showStartDate?: Date

  @Column({ type: 'timestamp' })
  showEndDate?: Date

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @ManyToOne(
    () => MenuGroup,
    (model) => model.menuGroupItems
  )
  @JoinColumn({ name: 'menuGroupId' })
  menuGroup: MenuGroup

  @ManyToOne(
    () => Menu,
    (model) => model.menuGroupItems
  )
  @JoinColumn({ name: 'menuId' })
  menu: Menu

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  static filterList(
    query: SelectQueryBuilder<MenuGroupItem>,
    params: TParsedParams
  ): SelectQueryBuilder<MenuGroupItem> {
    const { statusDelete, search, isActive, orderBy } = params

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('menuGroupItem.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('menuGroupItem.deletedAt IS NOT NULL')
    }

    // if (search) {
    //   query.andWhere(`menuGroupItem.title = ILIKE :search`, { search: `%${search}%` })
    // }

    // if (isActive !== undefined) {
    //   query.andWhere(
    //     `(menuGroupItem.isActive = :isActive)`,
    //     { isActive }
    //   )
    // }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          createdAt: 'menuGroupItem.createdAt',
          updatedAt: 'menuGroupItem.updatedAt',
        }

        const column = columnMap[item.column]

        if (column) {
          query.addOrderBy(
            column,
            item.direction.toUpperCase() as TOrderDirectionType,
          )
        }
      }
    } else {
      query.addOrderBy('menuGroupItem.updatedAt', 'DESC')
    }

    return query
  }
}