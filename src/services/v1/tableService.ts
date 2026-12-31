import QRCode from 'qrcode'
import sharp from 'sharp'

import { AppDataSource } from '~/configs/dataSource'

import { TParsedParams } from '~/helpers/paramHelper'
import { NotFound, BadRequest } from '~/helpers/exceptionHelper'
import { buildTableQrCard, TQrThemeKey } from '~/helpers/tableQrThemeHelper'

import repository from '~/repositories'
import { Table } from '~/entities/tableEntity'

import {
  type TCreateTableBody,
  type TUpdateTableBody
} from '~/validations/v1/tableValidation'

const escapeXml = (str: string) =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export default {
  getList: async (params: TParsedParams) => {
    return await repository.getListPaginate(Table, params)
  },

  create: (payload: TCreateTableBody): Promise<Table | null> => {
    return AppDataSource.transaction(async (trx) => {
      const dataPayload: Partial<Table> = {
        name: payload.name,
        seat: Number(payload?.seat ?? 0),
        isActive: Boolean(payload.isActive),
        description: payload?.description ?? null
      }

      const tableCreated = await repository.create(Table, dataPayload, trx)
      const table = await repository.findBy(Table, { field: 'id', value: tableCreated?.id })
      return table
    })
  },

  detail: async (tableId: string): Promise<Table | null> => {
    const table = await repository.findBy(Table, { field: 'id', value: tableId })

    if (!table) {
      throw new NotFound('Table not found')
    }

    return table
  },

  update: async (tableId: string, payload: TUpdateTableBody): Promise<Table | null> => {
    return AppDataSource.transaction(async (trx) => {
      const dataPayload: Partial<Table> = {
        name: payload.name,
        seat: Number(payload?.seat ?? 0),
        isActive: Boolean(payload.isActive),
        description: payload?.description ?? null
      }

      const table = await repository.findBy(Table, { field: 'id', value: tableId })

      if (!table) {
        throw new NotFound('Table not found')
      }

      await repository.updateBy(Table, {
        field: 'id',
        value: table.id
      }, dataPayload, trx)

      const updatedTable = await repository.findBy(Table, { field: 'id', value: table.id })
      return updatedTable
    })
  },

  generateQr: async (
    tableId: string,
  ) => {
    const table = await repository.findBy(Table, { field: 'id', value: tableId })
    if (!table) throw new NotFound('Table not found')
    if (!table.isActive) throw new BadRequest('Table is not active, cannot generate QR')

    const urlFe = (process.env.FE || '').replace(/\/$/, '')
    const qrPayload = `${urlFe}/qr?tId=${encodeURIComponent(table.id)}`
    const safeName = table.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

    const theme = 'gold'
    const layout = 'landscape'

    if (!theme && !layout) {
      const plainQrBuffer = await QRCode.toBuffer(qrPayload, {
        type: 'png',
        width: 400,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#ffffff'
        }
      })

      return {
        buffer: plainQrBuffer,
        filename: `qr-${safeName}.png`,
        contentType: 'image/png'
      }
    }

    const card = buildTableQrCard({
      tableName: table.name,
      domainFe: urlFe,
      // showDomain: false,
      // showSeat: false,
      maxSeat: table.seat,
      theme: theme ?? 'ocean',
      layout: layout ?? 'classic'
    })

    const qrBuffer = await QRCode.toBuffer(qrPayload, {
      type: 'png',
      width: card.qrSize,
      margin: 1
    })

    const finalBuffer = await sharp(Buffer.from(card.svg))
      .composite([{ input: qrBuffer, top: card.qrY, left: card.qrX }])
      .png()
      .toBuffer()

    return {
      buffer: finalBuffer,
      filename: `qr-${safeName}.png`,
      contentType: 'image/png'
    }
  }
}