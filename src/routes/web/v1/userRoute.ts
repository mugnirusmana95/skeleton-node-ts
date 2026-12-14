import express from 'express'
import { RenderView } from '~/helpers/renderViewHelper'

const app = express.Router()

app.get('/', (req: Req, res: Res) => {
  return RenderView(res, 'users', { title: 'Daftar User' })
})

export default app