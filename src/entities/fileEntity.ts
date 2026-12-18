import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  AfterLoad,
  ManyToOne,
  OneToOne,
  JoinColumn,
  SelectQueryBuilder
} from 'typeorm'

import { EStatusDelete, TOrderDirectionType, TParsedParams } from '~/helpers/paramHelper'

import { User } from '~/entities/userEntity'
import { Menu } from '~/entities/menuEntity'
import { MenuCategory } from '~/entities/menuCategoryEntity'
import { MenuGroup } from '~/entities/menuGroupEntity'

@Entity({ schema: 'storage', name: 'files' })
export class File {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'varchar' })
  name!: string

  @Column({ type: 'varchar' })
  originalFileName!: string

  @Column({ type: 'varchar' })
  extension!: string

  @Column({ type: 'varchar' })
  mimeType!: string

  @Column({
    type: 'bigint', transformer: {
      to: (value?: number) => value,
      from: (value?: string) => Number(value),
    }
  })
  size!: number

  @Column({ type: 'varchar' })
  path!: string

  @Column({ type: 'boolean' })
  isActive!: boolean

  @Column({ type: 'varchar' })
  checksum!: string

  @Column({ type: 'uuid' })
  createdBy?: string

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  @ManyToOne(
    () => User,
    (model) => model.files
  )
  @JoinColumn({ name: 'createdBy' })
  createdByUser?: User

  @OneToOne(
    () => Menu,
    (model) => model.file
  )
  menu!: Menu

  @OneToOne(
    () => MenuCategory,
    (model) => model.file
  )
  menuCategory?: MenuCategory

  @OneToOne(
    () => MenuGroup,
    (model) => model.file
  )
  menuGroup?: MenuGroup

  static filterList(
    query: SelectQueryBuilder<File>,
    params: TParsedParams
  ): SelectQueryBuilder<File> {
    const { statusDelete, search, isActive, orderBy } = params

    query
      .leftJoinAndSelect('file.createdByUser', 'user')
      .leftJoinAndSelect('user.profile', 'profile')
      .leftJoinAndSelect('profile.phoneCode', 'phoneCode')
      .leftJoinAndSelect('phoneCode.country', 'country')

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('file.deletedAt')
        .addSelect('user.deletedAt')
        .addSelect('profile.deletedAt')
        .addSelect('phoneCode.deletedAt')
        .addSelect('country.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('file.deletedAt IS NOT NULL')
    }

    if (search) {
      query.andWhere(
        `(file.name = :exact OR file.oroginalFileName ILIKE :like)`,
        { like: `%${search}%`, exact: search },
      )
    }

    if (isActive !== undefined) {
      query.andWhere(
        `(file.isActive = :isActive)`,
        { isActive }
      )
    }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          name: 'file.name',
          originalFileName: 'file.originalFileName',
          createdAt: 'file.createdAt',
          updatedAt: 'file.updatedAt',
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
      query.addOrderBy('file.createdAt', 'DESC')
    }

    return query
  }
}