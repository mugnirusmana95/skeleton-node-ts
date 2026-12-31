import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  JoinColumn,
  AfterLoad,
  OneToMany,
  ManyToOne,
  SelectQueryBuilder
} from 'typeorm'

import { EStatusDelete, TParsedParams } from '~/helpers/paramHelper'
import { PublicUserAuth } from '~/entities/publicUserAuthEntity'
import { Order } from '~/entities/orderEntity'

@Entity({ schema: 'master', name: 'tables' })
export class Table {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'varchar' })
  name!: string

  @Column({ type: 'integer' })
  seat?: number

  @Column({ type: 'boolean' })
  isActive!: boolean

  @Column({ type: 'text' })
  description?: string | null

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @OneToMany(
    () => PublicUserAuth,
    (model) => model.table
  )
  publicUserAuths!: PublicUserAuth[]
  publicUserAuth?: PublicUserAuth | null

  @OneToMany(
    () => Order,
    (model) => model.table
  )
  orders: Order[]

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  static filterList(
    query: SelectQueryBuilder<Table>,
    params: TParsedParams
  ): SelectQueryBuilder<Table> {
    const { statusDelete, search, status, orderBy } = params

    if (status === 1) {
      query.leftJoinAndMapOne(
        'table.publicUserAuth',
        PublicUserAuth,
        'publicUserAuth',
        'publicUserAuth.tableId = table.id AND publicUserAuth.isActive = :isActive',
        { isActive: true }
      )
    } else {
      query.leftJoinAndSelect('publicUserAuths.publicUser', 'publicUser')
    }

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('table.deletedAt')
      if (status === 1) {
        query.addSelect('publicUserAuth.deletedAt')
        query.addSelect('publicUser.deletedAt')
      } else {
        query.addSelect('publicUserAuths.deletedAt')
      }
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('table.deletedAt IS NOT NULL')
    }

    if (search) {
      query.andWhere(`table.name ILIKE :search`, { search })
    }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          name: 'table.name',
          seat: 'table.seat',
          createdAt: 'table.createdAt',
          updatedAt: 'table.updatedAt',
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
      query.addOrderBy('table.updatedAt', 'DESC')
    }

    return query
  }
}