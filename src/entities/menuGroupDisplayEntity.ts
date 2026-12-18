import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  AfterLoad,
  OneToOne,
  JoinColumn,
  SelectQueryBuilder
} from 'typeorm'

import { EStatusDelete, TOrderDirectionType, TParsedParams } from '~/helpers/paramHelper'
import { MenuGroup } from '~/entities/menuGroupEntity'

@Entity({ schema: 'master', name: 'menuGroupDisplays' })
export class MenuGroupDisplay {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'uuid' })
  menuGroupId: string

  @Column({ type: 'integer' })
  sequence!: number

  @Column({ type: 'timestamp' })
  startDate?: Date | null

  @Column({ type: 'timestamp' })
  endDate?: Date | null

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @OneToOne(
    () => MenuGroup,
    (model) => model.menuGroupDisplay
  )
  @JoinColumn({ name: 'menuGroupId' })
  menuGroup!: MenuGroup

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  static filterList(
    query: SelectQueryBuilder<MenuGroupDisplay>,
    params: TParsedParams
  ): SelectQueryBuilder<MenuGroupDisplay> {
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