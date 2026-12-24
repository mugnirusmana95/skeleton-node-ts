import { ObjectLiteral, SelectQueryBuilder } from 'typeorm'
import { EStatusDelete } from '~/helpers/paramHelper'

type TPaginationParams = {
  page: number
  limit: number
  statusDelete?: EStatusDelete
}

export type TPaginationResponse<T> = {
  list: T[]
  pagination: {
    page: number
    limit: number
    totalData: number
    totalWithoutFilter: number
    totalPage: number
    hasPrevPage: boolean
    hasNextPage: boolean
  }
}

export type TResGetListPaginate<T> = Promise<TPaginationResponse<T>>

export const paginate = async <T extends ObjectLiteral>(
  query: SelectQueryBuilder<T>,
  params: TPaginationParams,
): TResGetListPaginate<T> => {
  const { page, limit, statusDelete } = params
  const skip = (page - 1) * limit
  const alias = query.alias

  const target = query.expressionMap.mainAlias?.target
  let totalWithoutFilter = 0

  if (target) {
    const rawCountQuery = query.connection
      .getRepository(target)
      .createQueryBuilder(alias)

    if (statusDelete === EStatusDelete.WITH || statusDelete === EStatusDelete.ONLY) {
      rawCountQuery.withDeleted()
    }

    if (statusDelete === EStatusDelete.ONLY) {
      rawCountQuery.where(`${alias}.deletedAt IS NOT NULL`)
    }

    totalWithoutFilter = await rawCountQuery.getCount()
  }

  const totalData = await query.getCount()

  const idQuery = query
    .clone()
    .select(`${alias}.id`, 'id')
    .groupBy(`${alias}.id`)

  const originalOrderBys = query.expressionMap.orderBys
  idQuery.orderBy()

  for (const [column, order] of Object.entries(originalOrderBys)) {
    if (column.startsWith(`${alias}.`)) {
      const direction = typeof order === 'string' ? order : order.order
      const nulls = typeof order === 'string' ? undefined : order.nulls
      idQuery.addOrderBy(column, direction, nulls)
      idQuery.addGroupBy(column)
    }
  }

  const rawIds = await idQuery
    .offset(skip)
    .limit(limit)
    .getRawMany<{ id: string }>()

  const ids = rawIds.map((row) => row.id)

  let data: T[] = []

  if (ids.length > 0) {
    data = await query
      .clone()
      .andWhere(`${alias}.id IN (:...ids)`, { ids })
      .getMany()
  }

  const totalPage = Math.max(1, Math.ceil(totalData / limit))

  return {
    list: data,
    pagination: {
      page,
      limit,
      totalData,
      totalWithoutFilter,
      totalPage,
      hasPrevPage: page > 1,
      hasNextPage: page < totalPage,
    },
  }
}