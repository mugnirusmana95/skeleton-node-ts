import { z } from 'zod'
import { imageFile } from '~/validations/v1/fileValidation'

export const uploadFileSchema = z.object({
  file: imageFile,
})

export type TUploadFileSchema = z.infer<typeof uploadFileSchema>