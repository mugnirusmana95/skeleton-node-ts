import { ZodType } from 'zod'

import { UnprocessableEntity } from '~/helpers/exceptionHelper'

type TValidationTarget = 'body' | 'query' | 'params' | 'req'

const formatZodError = (
  issues: { path: PropertyKey[]; message: string }[]
) => {
  const object: Record<string, string> = {}
  const array: { field: string; message: string }[] = []

  for (const issue of issues) {
    const field = issue.path.map(String).join('.')

    if (!(field in object)) {
      object[field] = issue.message
      array.push({
        field,
        message: issue.message,
      })
    }
  }

  return { object, array }
}

export const validate = (
  schema: ZodType,
  target: TValidationTarget = 'body',
) => {
  return async (req: Req, res: Res, next: Next) => {
    res.locals.requestContext = {
      method: req.method,
      url: req.originalUrl,
      params: { ...req.params },
      query: { ...req.query },
      body: { ...req.body },
      auth: { ...req.auth },
    }

    const fileData = req.file
      ? { [req.file.fieldname]: req.file }
      : {}

    const dataToValidate = target === 'req'
      ? { ...req.params, ...req.body, ...req.query, ...fileData }
      : target === 'body'
        ? { ...req.body, ...fileData }
        : req[target]

    const result = await schema.safeParseAsync(dataToValidate)

    if (!result.success) {
      const validationResult = formatZodError(result.error.issues)

      throw new UnprocessableEntity('Error validation', validationResult)
    }

    if (target === 'body') {
      req.body = result.data
    }

    return next()
  }
}