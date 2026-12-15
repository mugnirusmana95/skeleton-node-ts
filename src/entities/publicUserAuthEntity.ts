
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  JoinColumn,
  AfterLoad,
  ManyToOne,
  SelectQueryBuilder
} from 'typeorm'

import { Table } from '~/entities/tableEntity'
import { PublicUser } from '~/entities/publicUserEntity'
import { EStatusDelete, TParsedParams } from '~/helpers/paramHelper'

@Entity({ schema: 'system', name: 'publicUserAuths' })
export class PublicUserAuth {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ type: 'uuid' })
  tableId!: string

  @Column({ type: 'uuid' })
  publicUserId!: string

  @Column({ type: 'boolean', default: true })
  isActive!: boolean

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamptz', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @ManyToOne(() => PublicUser, (publicUser) => publicUser.publicUserAuths, {
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  })
  @JoinColumn({ name: 'publicUserId', referencedColumnName: 'id' })
  publicUser!: PublicUser

  @ManyToOne(() => Table, (table) => table.publicUserAuths, {
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  })
  @JoinColumn({ name: 'tableId', referencedColumnName: 'id' })
  table!: Table

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = true
    }
  }

  static filterList(
    query: SelectQueryBuilder<PublicUserAuth>,
    params: TParsedParams
  ): SelectQueryBuilder<PublicUserAuth> {
    const { statusDelete, search, orderBy } = params

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('publicUserAuth.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('publicUserAuth.deletedAt IS NOT NULL')
    }

    if (search) {
      query.andWhere('publicUserAuth.email ILIKE :search', { search })
    }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          table: 'table.name',
          createdAt: 'publicUserAuth.createdAt',
          updatedAt: 'publicUserAuth.updatedAt',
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
      query.addOrderBy('publicUserAuth.updatedAt', 'DESC')
    }

    return query
  }
}
