// src/configs/view.ts
import fs from 'node:fs'
import path from 'node:path'
import nunjucks from 'nunjucks'
import type { Express } from 'express'

export const VIEW_PATH = path.resolve(process.cwd(), 'src/views')

const isProd = process.env.NODE_ENV === 'production'
const CSS_FILE = path.resolve(process.cwd(), 'public/assets/app.css')

let cachedVersion: number | undefined

const getAssetVersion = () => {
  if (isProd && cachedVersion) return cachedVersion
  try {
    cachedVersion = Math.floor(fs.statSync(CSS_FILE).mtimeMs)
  } catch {
    cachedVersion = Date.now()
  }
  return cachedVersion
}

export const setupView = (app: Express) => {
  const env = nunjucks.configure(VIEW_PATH, {
    autoescape: true,
    express: app,
    watch: !isProd,
  })

  app.set('view engine', 'html')

  env.addGlobal('assetVersion', getAssetVersion)
}