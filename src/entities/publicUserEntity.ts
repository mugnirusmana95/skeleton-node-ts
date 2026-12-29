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

import { PublicUserAuth } from '~/entities/publicUserAuthEntity'
import { UserToken } from '~/entities/userTokenEntity'
import { PhoneCode } from '~/entities/phoneCodeEntity'
import { Order } from '~/entities/orderEntity'
import { CartOrderItem } from '~/entities/cartOrderItemEntity'
import { EStatusDelete, TParsedParams } from '~/helpers/paramHelper'

@Entity({ schema: 'public', name: 'publicUsers' })
export class PublicUser {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'varchar' })
  title!: string

  @Column({ type: 'varchar' })
  name!: string

  @Column({ type: 'varchar' })
  phoneCodeId?: string

  @Column({ type: 'varchar' })
  phoneNumber: string

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @OneToMany(
    () => UserToken,
    (model) => model.publicUser
  )
  userTokens: UserToken[]

  @ManyToOne(
    () => PhoneCode,
    (model) => model.publicUsers
  )
  @JoinColumn({ name: 'phoneCodeId' })
  phoneCode: PhoneCode

  @OneToMany(
    () => PublicUserAuth,
    (publicUserAuth) => publicUserAuth.publicUser
  )
  publicUserAuths!: PublicUserAuth[]

  @OneToMany(
    () => Order,
    (model) => model.publicUser
  )
  orders: Order[]

  @OneToMany(
    () => CartOrderItem,
    (model) => model.publicUser
  )
  cartOrderItems: CartOrderItem[]

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  static filterList(
    query: SelectQueryBuilder<PublicUser>,
    params: TParsedParams
  ): SelectQueryBuilder<PublicUser> {
    const { statusDelete, search, orderBy } = params

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('publicUser.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('publicUser.deletedAt IS NOT NULL')
    }

    if (search) {
      query.andWhere(`publicUser.email ILIKE :search`, { search })
    }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          title: 'publicUser.title',
          name: 'publicUser.name',
          createdAt: 'publicUser.createdAt',
          updatedAt: 'publicUser.updatedAt',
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
      query.addOrderBy('publicUser.updatedAt', 'DESC')
    }

    return query
  }
}