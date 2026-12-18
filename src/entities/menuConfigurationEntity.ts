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

export enum EInputTypeMenuConfiguration {
  SINGLE = 1,
  MULTIPLE = 2
}

@Entity({ schema: 'master', name: 'menuConfigurations' })
export class MenuConfiguration {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'uuid' })
  menuId!: string

  @Column({ type: 'uuid' })
  menuMetaId!: string

  @Column({ type: 'integer' })
  sequence!: number

  @Column({ type: 'integer' })
  inputType: EInputTypeMenuConfiguration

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
    (model) => model.menuConfigurations
  )
  @JoinColumn({ name: 'menuId' })
  menu?: Menu

  @ManyToOne(
    () => MenuMeta,
    (model) => model.menuConfigurations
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
    query: SelectQueryBuilder<MenuConfiguration>,
    params: TParsedParams
  ): SelectQueryBuilder<MenuConfiguration> {
    const { statusDelete, search, orderBy } = params

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('menuConfiguration.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('menuConfiguration.deletedAt IS NOT NULL')
    }

    // if (search) {
    //   query.andWhere(`menuConfiguration.name ILIKE :search`, { search: `%${search}%` })
    // }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          name: 'menuConfiguration.name',
          createdAt: 'menuConfiguration.createdAt',
          updatedAt: 'menuConfiguration.updatedAt',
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
      query.addOrderBy('menuConfiguration.updatedAt', 'DESC')
    }

    return query
  }
}