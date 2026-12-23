import { EntityManager } from 'typeorm'
import { AppDataSource } from '~/configs/dataSource'

import { TParsedParams } from '~/helpers/paramHelper'
import { NotFound } from '~/helpers/exceptionHelper'

import { TCreateMenuBody, TUpdateMenuBody } from '~/validations/v1/menuValidation'
import fileService from '~/services/v1/fileService'

import repository, { TResGetListPaginate } from '~/repositories'
import { Menu } from '~/entities/menuEntity'
import { File } from '~/entities/fileEntity'

const dirPathFile = 'menus'

const detail = async (id: string, trx?: EntityManager) => {
  const data = await repository.findBy(Menu, {
    field: 'id',
    value: id,
    withRelation: [
      { relation: 'menu.menuCategory', alias: 'menuCategory' },
      { relation: 'menu.file', alias: 'file' },
    ]
  }, trx)

  if (!detail) {
    throw new NotFound('Menu not found')
  }

  return data
}

export default {
  getList: async (params: TParsedParams): TResGetListPaginate<Menu> => {
    return await repository.getListPaginate(Menu, params)
  },

  create: async (payload: TCreateMenuBody, image?: Express.Multer.File, createdBy?: string) => {
    let resultFileService: File | null = null

    try {
      return AppDataSource.transaction(async (trx) => {
        let menuPayload: Partial<Menu> = {
          categoryId: payload?.categoryId,
          name: payload.name,
          slug: payload.slug,
          basePrice: Number(payload.basePrice),
          realPrice: Number(payload.realPrice),
          isActive: payload.isActive,
          description: payload.description
        }

        if (image) {
          resultFileService = await fileService.save(image, dirPathFile, createdBy, trx)
          if (resultFileService) {
            menuPayload.fileId = resultFileService.id
          }
        }

        const createMenu = await repository.create(Menu, menuPayload, trx)

        const data = await detail(createMenu.id, trx)
        return data
      })
    } catch (error) {
      if (resultFileService) {
        await fileService.removeStorage(resultFileService).catch(() => { })
      }

      throw error
    }
  },

  show: async (id: string) => detail(id),

  update: async (id: string, payload: TUpdateMenuBody, image?: Express.Multer.File, updatedBy?: string) => {
    let resultFileService: File | null = null

    try {
      return AppDataSource.transaction(async (trx) => {
        let menuPayload: Partial<Menu> = {
          categoryId: payload?.categoryId,
          name: payload.name,
          basePrice: Number(payload.basePrice),
          realPrice: Number(payload.realPrice),
          isActive: payload.isActive,
          description: payload.description
        }

        const menu = await detail(id, trx)

        if (image) {
          resultFileService = await fileService.save(image, dirPathFile, updatedBy, trx)
          if (resultFileService) {
            menuPayload.fileId = resultFileService.id
          }

          if (menu?.fileId) {
            const lastFile = await fileService.removeRecord(menu.fileId, true, trx)
            await fileService.removeStorage(lastFile).catch(() => { })
          }
        }

        await repository.updateBy(
          Menu,
          { field: 'id', value: id },
          menuPayload,
          trx
        )

        const data = await detail(id, trx)

        return data
      })
    } catch (error) {
      if (resultFileService) {
        await fileService.removeStorage(resultFileService).catch(() => { })
      }

      throw error
    }
  },

  delete: async (id: string, permanentDelete?: boolean): Promise<Menu | null> => {
    return await AppDataSource.transaction(async (trx) => {
      let deletedFile: File | null = null

      const menu = await detail(id, trx)

      //add condition => when permanentDelete is true, cannot delete the data if the data is used on transaction
      //here
      //add condition => when permanentDelete is true, cannot delete the data if the data is used on transaction

      if (menu?.fileId) {
        deletedFile = await fileService.removeRecord(
          menu.fileId,
          permanentDelete,
          trx
        )
      }

      await repository.deleteBy(
        Menu,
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

      return menu
    })
  },
}