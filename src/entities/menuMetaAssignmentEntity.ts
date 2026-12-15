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
  ManyToOne,
  JoinColumn,
} from 'typeorm'

import { EStatusDelete, TParsedParams } from '~/helpers/paramHelper'

import { Menu } from '~/entities/menuEntity'
import { MenuMeta } from '~/entities/menuMetaEntity'
import { MenuMetaOption } from '~/entities/menuMetaOptionEntity'

@Entity({ schema: 'master', name: 'menuMetaAssignments' })
export class MenuMetaAssignment {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'uuid' })
  menuId!: string

  @Column({ type: 'uuid' })
  menuMetaId!: string

  @Column({ type: 'integer' })
  minSelect!: number

  @Column({ type: 'integer' })
  maxSelect!: number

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

  @ManyToOne(
    () => Menu,
    (model) => model.menuMetaAssignments
  )
  @JoinColumn({ name: 'menuId' })
  menu?: Menu

  @ManyToOne(
    () => MenuMeta,
    (model) => model.menuMetaAssignments
  )
  @JoinColumn({ name: 'menuMetaId' })
  menuMeta?: MenuMeta

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  static filterList(
    query: SelectQueryBuilder<MenuMetaAssignment>,
    params: TParsedParams
  ): SelectQueryBuilder<MenuMetaAssignment> {
    const { statusDelete, search, orderBy } = params

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('menuMeta.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('menuMeta.deletedAt IS NOT NULL')
    }

    // if (search) {
    //   query.andWhere(`menuMeta.name ILIKE :search`, { search: `%${search}%` })
    // }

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

    return query
  }
}