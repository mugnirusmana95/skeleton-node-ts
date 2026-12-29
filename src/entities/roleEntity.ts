import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToMany,
  OneToOne,
  AfterLoad
} from 'typeorm'

import { User } from '~/entities/userEntity'
import { RolePermission } from './rolePermissionEntity'
import { SelectQueryBuilder } from 'typeorm/browser'
import { EStatusDelete, TParsedParams } from '~/helpers/paramHelper'

@Entity({ schema: 'master', name: 'roles' })
export class Role {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'varchar' })
  code!: string

  @Column({ type: 'varchar' })
  name!: string

  @Column({ type: 'boolean' })
  isActive!: boolean

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date

  @DeleteDateColumn({ nullable: true, type: 'timestamp', select: false })
  deletedAt?: Date

  isDeleted?: boolean

  @OneToMany(
    () => User,
    (model) => model.role
  )
  users!: User[]

  @OneToMany(
    () => RolePermission,
    (model) => model.role
  )
  rolePermissions!: RolePermission[]

  @OneToOne(
    () => RolePermission,
    (model) => model.role
  )
  rolePermission!: RolePermission

  @AfterLoad()
  computeIsDeleted() {
    if (typeof this.deletedAt === 'undefined' || !this.deletedAt) {
      delete this.isDeleted
    } else {
      this.isDeleted = this.deletedAt ? true : false
    }
  }

  static filterList(
    query: SelectQueryBuilder<Role>,
    params: TParsedParams
  ): SelectQueryBuilder<Role> {
    const {
      statusDelete,
      search,
      withoutIds,
      isActive,
      date,
      startDate,
      endDate,
      orderBy,
    } = params

    query
      .leftJoinAndSelect('role.rolePermission', 'rolePermission')

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('role.deletedAt')
        .addSelect('rolePermission.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('role.deletedAt IS NOT NULL')
    }

    if (search) {
      query.andWhere(`(role.code ILIKE :search OR role.name ILIKE :search)`, { search: `%${search}%` })
    }

    if (withoutIds && withoutIds.length > 0) {
      query.andWhere('role.id NOT IN (:...withoutIds)', { withoutIds })
    }

    if (isActive !== undefined) {
      query.andWhere('role.isActive = :isActive', { isActive })
    }

    if (date) {
      query.andWhere(`role.createdAt = :date`, { date })
    }

    if (startDate && endDate) {
      query.andWhere('role.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
    }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          code: 'role.code',
          name: 'role.name',
          createdAt: 'role.createdAt',
          updatedAt: 'role.updatedAt',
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
      query.addOrderBy('role.updatedAt', 'DESC')
    }

    return query
  }
}