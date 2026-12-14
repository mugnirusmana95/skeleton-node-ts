import { UPLOAD_PATH } from '~/helpers/uploadHelper'
import { Forbidden } from '~/helpers/exceptionHelper'
import { storage } from '~/configs/storage'
import { verifySignedUrl } from '~/helpers/signedUrlHelper'
import path from 'node:path'

export default {
  view: async (req: Req, res: Res) => {
    const segments = req.params.path as unknown as string[]
    const key = `${UPLOAD_PATH}/${segments.join('/')}`
    const verify = verifySignedUrl(key, req.query.expires, req.query.signature)
    if (!verify) {
      throw new Forbidden('Link is invalid or has expired')
    }

    const stream = await storage.getStream(key)

    res.type(path.extname(key))
    res.setHeader('Content-Disposition', 'inline')
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
    res.setHeader('Pragma', 'no-cache')
    res.setHeader('Expires', '0')
    stream.on('error', (err) => res.destroy(err))
    stream.pipe(res)
  }
}