import { EntityManager } from 'typeorm'
import { AppDataSource } from '~/configs/dataSource'

import { parseParams } from '~/helpers/paramHelper'
import { NotFound, BadRequest } from '~/helpers/exceptionHelper'

import { TCreateMenuCategoryBody, TUpdateMenuCategoryBody } from '~/validations/v1/menuCategoryValidation'
import fileService from '~/services/v1/fileService'

import repository, { TResGetListPaginate } from '~/repositories'
import { Menu } from '~/entities/menuEntity'
import { MenuCategory } from '~/entities/menuCategoryEntity'
import { File } from '~/entities/fileEntity'

const dirPathFile = 'menu-categories'

const detail = async (id: string, trx?: EntityManager) => {
  const data = await repository.findBy(MenuCategory, {
    field: 'id',
    value: id,
    withRelation: [
      { relation: 'menuCategory.file', alias: 'file' },
    ],
  }, trx)

  if (!data) {
    throw new NotFound('Menu category not found')
  }

  return data
}

export default {
  getList: async (req: Req): TResGetListPaginate<MenuCategory> => {
    const params = parseParams(req)
    return await repository.getListPaginate(MenuCategory, params)
  },

  create: async (
    payload: TCreateMenuCategoryBody,
    image: Express.Multer.File | undefined,
    createdBy: string | undefined
  ): Promise<MenuCategory | null> => {
    let resultFileService: File | null = null

    try {
      return await AppDataSource.transaction(async (trx) => {
        const menuCategoryPayload: Partial<MenuCategory> = {
          name: payload.name,
          slug: payload.slug,
          isActive: payload.isActive,
          description: payload.description,
        }

        if (image) {
          resultFileService = await fileService.save(
            image,
            dirPathFile,
            createdBy,
            trx
          )
          if (resultFileService) {
            menuCategoryPayload.fileId = resultFileService.id
          }
        }

        const createMenuCategory = await repository.create(
          MenuCategory,
          menuCategoryPayload,
          trx
        )

        const data = await detail(createMenuCategory.id, trx)

        return data
      })
    } catch (error) {
      if (resultFileService) {
        await fileService.removeStorage(resultFileService).catch(() => { })
      }

      throw error
    }
  },

  show: async (id: string): Promise<MenuCategory | null> => detail(id),

  update: async (
    id: string,
    payload: TUpdateMenuCategoryBody,
    image?: Express.Multer.File,
    updatedBy?: string
  ) => {
    let resultFileService: File | null = null

    try {
      return await AppDataSource.transaction(async (trx) => {
        const menuCategoryPayload: Partial<MenuCategory> = {
          name: payload.name,
          isActive: payload.isActive,
          description: payload.description,
        }

        const menuCategory = await detail(id, trx)

        if (image) {
          resultFileService = await fileService.save(
            image,
            dirPathFile,
            updatedBy,
            trx
          )

          //set new fileId to update
          if (resultFileService) {
            menuCategoryPayload.fileId = resultFileService.id
          }

          //remove latest record and file
          if (menuCategory?.fileId) {
            const lastFile = await fileService.removeRecord(menuCategory.fileId, true, trx)
            await fileService.removeStorage(lastFile).catch(() => { })
          }
        }

        await repository.updateBy(
          MenuCategory,
          { field: 'id', value: id },
          menuCategoryPayload,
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

  delete: async (id: string, permanentDelete?: boolean): Promise<MenuCategory | null> => {
    return await AppDataSource.transaction(async (trx) => {
      let deletedFile: File | null = null

      const menuCategory = await detail(id, trx)

      if (permanentDelete) {
        const totalUsed = await repository.count(Menu, {
          where: {
            condition: 'menu.categoryId = :id',
            value: { id }
          }
        }, trx)

        if (totalUsed > 0) {
          throw new BadRequest('Menu category is used, cannot delete permanent')
        }
      }

      if (menuCategory?.fileId) {
        deletedFile = await fileService.removeRecord(
          menuCategory.fileId,
          permanentDelete,
          trx
        )
      }

      await repository.deleteBy(
        MenuCategory,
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

      return menuCategory
    })
  },
}