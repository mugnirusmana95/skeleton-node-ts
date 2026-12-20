import fs from 'node:fs'
import path from 'node:path'
import type { Response } from 'express'
import { VIEW_PATH } from '~/configs/view'
import { InternalServer } from '~/helpers/exceptionHelper'

export const RenderView = (
  res: Response,
  view: string,
  params: Record<string, unknown> = {},
) => {
  const clean = view.replace(/^\/+|\/+$/g, '')

  const full = path.resolve(VIEW_PATH, clean)
  if (full !== VIEW_PATH && !full.startsWith(VIEW_PATH + path.sep)) {
    throw new InternalServer('Invalid view path')
  }

  const isDir = fs.existsSync(full) && fs.statSync(full).isDirectory()
  const target = isDir ? (clean ? `${clean}/index` : 'index') : clean

  return res.render(target, params)
}