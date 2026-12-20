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
  OneToOne,
  JoinColumn,
} from 'typeorm'

import { EStatusDelete, TParsedParams } from '~/helpers/paramHelper'

import { Menu } from '~/entities/menuEntity'
import { File } from '~/entities/fileEntity'

@Entity({ schema: 'master', name: 'menuCategories' })
export class MenuCategory {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'varchar' })
  name!: string

  @Column({ type: 'varchar' })
  slug!: string

  @Column({ type: 'uuid' })
  fileId!: string | null

  @Column({ type: 'boolean' })
  isActive!: boolean

  @Column({ type: 'text' })
  description?: string | null

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @OneToMany(
    () => Menu,
    (model) => model.menuCategory
  )
  menus!: Menu[]

  @OneToOne(
    () => File,
    (model) => model.menuCategory
  )
  @JoinColumn({ name: 'fileId' })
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
    query: SelectQueryBuilder<MenuCategory>,
    params: TParsedParams
  ): SelectQueryBuilder<MenuCategory> {
    const { statusDelete, search, isActive, orderBy } = params

    query
      .leftJoinAndSelect('menuCategory.file', 'file')

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('menuCategory.deletedAt')
        .addSelect('file.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('menuCategory.deletedAt IS NOT NULL')
    }

    if (search) {
      query.andWhere(`menuCategory.name ILIKE :search`, { search: `%${search}%` })
    }

    if (isActive !== undefined) {
      query.andWhere(`menuCategory.isActive = :isActive`, { isActive })
    }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          name: 'menuCategory.name',
          createdAt: 'menuCategory.createdAt',
          updatedAt: 'menuCategory.updatedAt',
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
      query.addOrderBy('menuCategory.updatedAt', 'DESC')
    }

    return query
  }
}