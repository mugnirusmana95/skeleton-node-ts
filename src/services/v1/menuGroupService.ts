import { EntityManager } from 'typeorm'
import { AppDataSource } from '~/configs/dataSource'

import { NotFound, BadRequest } from '~/helpers/exceptionHelper'
import { TArrayRelationType } from '~/helpers/entityHelper'
import { parseParams } from '~/helpers/paramHelper'
import { TResGetListPaginate } from '~/helpers/paginationHelper'

import { TCreateMenuGroupBody, TUpdateMenuGroupBody } from '~/validations/v1/menuGroupValidation'

import fileService from '~/services/v1/fileService'
import repository, { type TUpdateManyByItem } from '~/repositories'
import { MenuGroup } from '~/entities/menuGroupEntity'
import { MenuGroupItem } from '~/entities/menuGroupItemEntity'
import { MenuGroupDisplay } from '~/entities/menuGroupDisplayEntity'
import { File } from '~/entities/fileEntity'

const dirPathFile = 'menu-groups'

const fullRelation: TArrayRelationType = [
  { relation: 'menuGroup.file', alias: 'file' },
  { relation: 'menuGroup.menuGroupItems', alias: 'menuGroupItems' },
  { relation: 'menuGroupItems.menu', alias: 'menu' },
  { relation: 'menu.menuCategory', alias: 'menuCategory' },
  { relation: 'menu.file', alias: 'file' },
  { relation: 'menu.menuConfiguration', alias: 'menuConfiguration' },
  { relation: 'menuMetaOptions.menuMetaOptions', alias: 'menuMetaOptions' }
]

const detail = async (id: string, customRelation?: TArrayRelationType, trx?: EntityManager): Promise<MenuGroup> => {
  const data = await repository.findBy(MenuGroup, {
    field: 'id',
    value: id,
    withRelation: customRelation
  }, trx)

  if (!data) {
    throw new NotFound('Menu group not found')
  }

  return data
}

export default {
  getList: async (req: Req): TResGetListPaginate<MenuGroup> => {
    const params = parseParams(req)
    return await repository.getListPaginate(MenuGroup, params)
  },

  create: async (
    payload: TCreateMenuGroupBody,
    image?: Express.Multer.File,
    createdBy?: string
  ): Promise<MenuGroup | null> => {
    let fileResult: File | null = null

    try {
      return AppDataSource.transaction(async (trx) => {
        let menuGroupPayload: Partial<MenuGroup> = {
          title: payload?.title,
          subtitle: payload?.subtitle,
          note: payload?.note,
          layout: payload?.layout,
          customStyle: JSON.stringify(payload?.customStyle ?? {})
        }

        if (image) {
          fileResult = await fileService.save(image, dirPathFile, createdBy, trx)
          if (fileResult) {
            menuGroupPayload.fileId = fileResult.id
          }
        }

        const createMenuGroup = await repository.create(MenuGroup, menuGroupPayload, trx)

        const dataMenuGroupItems: Partial<MenuGroupItem>[] = []
        for (const item of payload.items) {
          dataMenuGroupItems.push({
            menuGroupId: createMenuGroup.id,
            menuId: item.menuId
          })
        }

        if (dataMenuGroupItems.length > 0) {
          await repository.createMany(MenuGroupItem, dataMenuGroupItems, trx)
        }

        const data = await detail(createMenuGroup.id, fullRelation, trx)
        return data
      })
    } catch (error) {
      if (fileResult) {
        await fileService.removeStorage(fileResult).catch(() => { })
      }
      throw error
    }
  },

  show: async (id: string): Promise<MenuGroup | null> => detail(id, fullRelation),

  udpate: async (
    id: string,
    payload: TUpdateMenuGroupBody,
    image?: Express.Multer.File,
    createdBy?: string
  ): Promise<MenuGroup | null> => {
    let fileResult: File | null = null

    try {
      return AppDataSource.transaction(async (trx) => {
        const menuGroup = await detail(id, undefined, trx)
        const lastFileId = menuGroup.fileId
        let menuGroupPayload: Partial<MenuGroup> = {
          title: payload?.title,
          subtitle: payload?.subtitle,
          note: payload?.note,
          layout: payload?.layout,
          customStyle: JSON.stringify(payload?.customStyle ?? {})
        }

        if (image) {
          fileResult = await fileService.save(image, dirPathFile, createdBy, trx)
          if (fileResult) {
            menuGroupPayload.fileId = fileResult.id
          }
        }

        await repository.updateBy(MenuGroup,
          { field: 'id', value: menuGroup.id },
          menuGroupPayload,
          trx
        )

        const payloadMenuGroupItemsCreate: Partial<MenuGroupItem>[] = []
        const payloadMenuGroupItemsUpdate: TUpdateManyByItem<MenuGroupItem>[] = []
        const payloadMenuGroupItemsDelete: string[] = []

        for (const item of payload.items) {
          if (item.id) {
            payloadMenuGroupItemsUpdate.push({
              filter: { field: 'id', value: item.id },
              payload: {
                menuGroupId: id,
                menuId: item.menuId
              }
            })
          } else {
            payloadMenuGroupItemsCreate.push({
              menuGroupId: id,
              menuId: item.menuId
            })
          }
        }

        const existingItems = await repository.getBy(
          MenuGroupItem,
          { field: 'menuGroupId', value: id },
          trx
        )

        const incomingItemIds = new Set(
          payload.items.flatMap((item) => item.id ? [item.id] : [])
        )

        for (const item of existingItems) {
          if (!incomingItemIds.has(item.id)) {
            payloadMenuGroupItemsDelete.push(item.id)
          }
        }

        if (payloadMenuGroupItemsCreate.length > 0) {
          await repository.createMany(MenuGroupItem, payloadMenuGroupItemsCreate, trx)
        }

        if (payloadMenuGroupItemsUpdate.length > 0) {
          await repository.updateManyBy(MenuGroupItem, payloadMenuGroupItemsUpdate, trx)
        }

        if (payloadMenuGroupItemsDelete.length > 0) {
          await repository.deleteManyBy(
            MenuGroupItem,
            {
              field: 'id',
              values: payloadMenuGroupItemsDelete,
              permanentDelete: true
            },
            trx
          )
        }

        if (image && fileResult && lastFileId) {
          const lastFile = await fileService.removeRecord(id, true, trx)
          if (lastFile) {
            await fileService.removeStorage(lastFile).catch(() => { })
          }
        }

        const data = await detail(id, fullRelation, trx)
        return data
      })
    } catch (error) {
      if (fileResult) {
        await fileService.removeStorage(fileResult).catch(() => { })
      }
      throw error
    }
  },

  delete: async (id: string, permanentDelete?: boolean): Promise<MenuGroup | null> => {
    return await AppDataSource.transaction(async (trx) => {
      let deletedFile: File | null = null

      const menuGroup = await detail(id, null, trx)

      if (permanentDelete) {
        const totalUsed = await repository.count(MenuGroupDisplay, {
          where: {
            condition: 'menu.menuGroupId = :id',
            value: { id }
          }
        }, trx)

        if (totalUsed > 0) {
          throw new BadRequest('Menu group is used, cannot delete permanent')
        }
      }

      if (menuGroup?.fileId) {
        deletedFile = await fileService.removeRecord(
          menuGroup.fileId,
          permanentDelete,
          trx
        )
      }

      await repository.deleteBy(
        MenuGroup,
        {
          field: 'id',
          value: id,
          permanentDelete
        },
        trx
      )

      if (deletedFile && permanentDelete) {
        await fileService.removeStorage(deletedFile).catch(() => { })
      }

      return menuGroup
    })
  },
}