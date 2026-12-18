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
import { MenuGroupItem } from '~/entities/menuGroupItemEntity'
import { MenuGroupDisplay } from '~/entities/menuGroupDisplayEntity'
import { File } from '~/entities/fileEntity'

export enum ELayoutMenuGroup {
  SLIDER = 1, //scroll to the right
  GRID_2_BOX = 2, //list to bottom 2 box per row
  FEATURED = 3, //list to bottom 1 box per row, show only image + show menu name when hovered
  FEATURED_3_BOX = 4, //list to bottom 3 box per row, show only image + show menu name when hovered
  COMPACT = 5 //list to bottom 3 box per row, show only menu name
}

@Entity({ schema: 'master', name: 'menuGroups' })
export class MenuGroup {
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

  @Column({ type: 'integer' })
  layout!: ELayoutMenuGroup

  @Column({ type: 'text' })
  customStyle?: string | null

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @OneToMany(
    () => MenuGroupItem,
    (model) => model.menuGroup
  )
  menuGroupItems: MenuGroupItem[]

  @OneToOne(
    () => MenuGroupDisplay,
    (model) => model.menuGroup
  )
  @JoinColumn({ name: 'menuGroupId' })
  menuGroupDisplay?: MenuGroupDisplay

  @OneToOne(
    () => File,
    (model) => model.menuGroup
  )
  file?: File

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  static filterList(
    query: SelectQueryBuilder<MenuGroup>,
    params: TParsedParams
  ): SelectQueryBuilder<MenuGroup> {
    const { statusDelete, search, isActive, orderBy } = params

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('menuGroup.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('menuGroup.deletedAt IS NOT NULL')
    }

    if (search) {
      query.andWhere(`menuGroup.title = ILIKE :search`, { search: `%${search}%` })
    }

    if (isActive !== undefined) {
      query.andWhere(
        `(menuGroup.isActive = :isActive)`,
        { isActive }
      )
    }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          title: 'menuGroup.title',
          createdAt: 'menuGroup.createdAt',
          updatedAt: 'menuGroup.updatedAt',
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
      query.addOrderBy('menuGroup.updatedAt', 'DESC')
    }

    return query
  }
}