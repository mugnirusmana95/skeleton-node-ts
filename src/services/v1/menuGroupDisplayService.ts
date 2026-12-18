import { EntityManager } from 'typeorm'
import { AppDataSource } from '~/configs/dataSource'

import repository, { TUpdateManyByItem } from '~/repositories'
import { MenuGroupDisplay } from '~/entities/menuGroupDisplayEntity'
import { TUpdateMenuGroupDisplayBody } from '~/validations/v1/menuGroupDisplayValidation'

const getData = async (trx?: EntityManager): Promise<MenuGroupDisplay[]> => {
  const data = await repository.getList(MenuGroupDisplay, undefined, trx)
  return data
}

export default {
  show: async (): Promise<MenuGroupDisplay[]> => getData(),

  update: async (payload: TUpdateMenuGroupDisplayBody): Promise<MenuGroupDisplay[]> => {
    return AppDataSource.transaction(async (trx) => {
      await trx.query('SET CONSTRAINTS ALL DEFERRED')

      const payloadCreate: Partial<MenuGroupDisplay>[] = []
      const payloadUpdate: TUpdateManyByItem<MenuGroupDisplay>[] = []
      const payloadDelete: string[] = []

      for (const item of payload.items) {
        const data: Partial<MenuGroupDisplay> = {
          menuGroupId: item.menuGroupId,
          sequence: item.sequence,
          startDate: item.startDate,
          endDate: item.endDate,
        }

        if (item.id) {
          payloadUpdate.push({ filter: { field: 'id', value: item.id }, payload: data })
        } else {
          payloadCreate.push(data)
        }
      }

      const existingItems = await repository.get(MenuGroupDisplay, {
        withSelect: ['menuGroupDisplay.id'],
      }, trx)

      const incomingIds = new Set(
        payload.items.flatMap((item) => (item.id ? [item.id] : [])),
      )

      for (const item of existingItems) {
        if (!incomingIds.has(item.id)) payloadDelete.push(item.id)
      }

      if (payloadDelete.length > 0) {
        await repository.deleteManyBy(
          MenuGroupDisplay,
          { field: 'id', values: payloadDelete, permanentDelete: true },
          trx,
        )
      }

      if (payloadUpdate.length > 0) {
        await repository.updateManyBy(MenuGroupDisplay, payloadUpdate, trx)
      }

      if (payloadCreate.length > 0) {
        await repository.createMany(MenuGroupDisplay, payloadCreate, trx)
      }

      return getData(trx)
    })
  }
}