import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  AfterLoad,
  SelectQueryBuilder
} from 'typeorm'

import { EStatusDelete, TParsedParams } from '~/helpers/paramHelper'

export enum EStatusCronLog {
  RUNNING = 'running',
  SUCCESS = 'success',
  FAILED = 'failed'
}

@Entity({ schema: 'system', name: 'cronLogs' })
export class CronLog {
  @PrimaryGeneratedColumn("uuid")
  id!: string

  @Column({ type: 'varchar' })
  name!: string

  @Column({ type: 'varchar' })
  status!: EStatusCronLog

  @Column({ type: 'timestamptz', nullable: true })
  startedAt?: Date

  @Column({ type: 'timestamptz', nullable: true })
  finishedAt?: Date

  @Column({ type: 'integer' })
  durationMs?: number

  @Column({ type: 'varchar', nullable: true })
  errorName?: string

  @Column({ type: 'varchar', nullable: true })
  errorMessage?: string

  @Column({ type: 'varchar', nullable: true })
  errorStack?: string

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

  static filterList(
    query: SelectQueryBuilder<CronLog>,
    params: TParsedParams
  ): SelectQueryBuilder<CronLog> {
    const { statusDelete, search, status, orderBy } = params
    const cronLogStatus = status as EStatusCronLog

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      query
        .withDeleted()
        .addSelect('cronLog.deletedAt')
    }

    if (statusDelete === EStatusDelete.ONLY) {
      query.andWhere('cronLog.deletedAt IS NOT NULL')
    }

    if (search) {
      query.andWhere(`cronLog.name ILIKE :search`, { search })
    }

    if (cronLogStatus) {
      query.andWhere(`cronLog.status = :statusLog`, { statusLog: cronLogStatus })
    }

    if (orderBy && orderBy.length > 0) {
      for (const item of orderBy) {
        const columnMap: Record<string, string> = {
          name: 'cronLog.name',
          status: 'cronLog.status',
          createdAt: 'cronLog.createdAt',
          updatedAt: 'cronLog.updatedAt',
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
      query.addOrderBy('cronLog.updatedAt', 'DESC')
    }

    return query
  }
}