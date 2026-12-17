import { AppDataSource } from '~/configs/dataSource'
import { EntityManager } from 'typeorm'

import { storage } from '~/configs/storage'

import { parseParams } from '~/helpers/paramHelper'
import { uploadFile, fileKey } from '~/helpers/uploadHelper'
import { NotFound, Forbidden, InternalServer } from '~/helpers/exceptionHelper'

import { File } from '~/entities/fileEntity'
import repository, { TResGetListPaginate } from '~/repositories'

const getDetail = async (
  id: string,
  options: {
    checkActive: boolean
    trx?: EntityManager
  }
) => {
  const file = await repository.findBy(
    File,
    {
      field: 'id',
      value: id,
      withRelation: [
        { relation: 'file.createdByUser', alias: 'user' },
        { relation: 'user.profile', alias: 'profile' },
        { relation: 'profile.phoneCode', alias: 'phoneCode' },
        { relation: 'phoneCode.country', alias: 'country' },
      ],
    },
    options?.trx
  )

  if (!file) {
    throw new NotFound('File not found')
  }

  if (options?.checkActive && !file.isActive) {
    throw new Forbidden('File is not active, cannot load file')
  }

  return file
}

export default {
  getList: async (req: Req): TResGetListPaginate<File> => {
    const params = parseParams(req)
    return await repository.getListPaginate(File, params)
  },

  save: async (
    file: Express.Multer.File,
    folder: string,
    createdBy?: string,
    trx?: EntityManager,
  ): Promise<File | null> => {
    const stored = await uploadFile(file, folder)

    try {
      const payload = {
        ...stored,
        createdBy: createdBy ?? undefined,
      }

      const manager = trx ?? AppDataSource.manager

      return await manager.transaction(async (managerTrx) => {
        return repository.create(File, payload, managerTrx)
      })
    } catch (error) {
      await storage.remove(fileKey(stored)).catch(() => { })
      throw error
    }
  },

  find: async (id: string, trx?: EntityManager) => getDetail(id, {
    checkActive: true,
    trx: trx
  }),

  getUrl: async (
    id: string,
    expiresIn = Number(process.env.UPLOAD_URL_EXPIRES ?? 3600),
  ) => {
    const file = await getDetail(id, {
      checkActive: true,
      trx: undefined
    })

    const url = await storage.getUrl(
      {
        id: file.id,
        key: fileKey(file),
        originalFileName: file.originalFileName,
        mimeType: file.mimeType,
      },
      expiresIn,
    )

    return { ...file, url, expiredAt: new Date(Date.now() + expiresIn * 1000) }
  },

  activation: async (id: string, isActive: boolean) => {
    return AppDataSource.transaction(async (trx) => {
      const file = await getDetail(id, {
        checkActive: false,
        trx
      })

      await repository.updateBy(File, {
        field: 'id',
        value: id
      }, {
        isActive
      }, trx)

      return getDetail(file.id, {
        checkActive: false,
        trx
      })
    })
  },

  remove: async (id: string, permanentDelete?: boolean) => {
    const file = await AppDataSource.transaction(async (trx) => {
      const file = await getDetail(id, {
        checkActive: true,
        trx,
      })

      if (!file) {
        throw new NotFound('File not found')
      }

      await repository.deleteBy(File, {
        field: 'id',
        value: id,
        permanentDelete
      }, trx)

      return file
    })

    if (permanentDelete) {
      await storage.remove(fileKey(file))
    }

    return file
  },

  removeRecord: async (
    id: string,
    permanentDelete?: boolean,
    trx?: EntityManager
  ) => {
    const file = await getDetail(id, {
      checkActive: true,
      trx,
    })

    if (!file) {
      throw new NotFound('File not found')
    }

    await repository.deleteBy(
      File,
      {
        field: 'id',
        value: id,
        permanentDelete
      },
      trx
    )

    return file
  },

  removeStorage: async (file: File) => {
    await storage.remove(fileKey(file))
  }
}