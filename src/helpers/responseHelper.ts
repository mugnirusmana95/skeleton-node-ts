type TResponseParams<T = unknown> = {
  status: number
  message?: string
  data?: T
  field?: T
}

export type TResponseResult<T = unknown> = {
  status: number
  isSuccess: boolean
  message?: string
  data?: T
  field?: T
}

type TFileResponseParams = {
  buffer: Buffer
  filename: string
  contentType: string
  status?: number
}

const defaultMessage: Record<number, string> = {
  200: 'Success',
  201: 'Created',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  422: 'Unprocessable Entity',
  500: 'Internal Server Error'
}

export const response = <T = unknown>(
  res: Res,
  params: TResponseParams<T>
) => {
  const { status, message, data, field } = params

  const isSuccess = status >= 200 && status < 300
  const currentMessage = message || defaultMessage[status] || 'Internal Server Error'

  const result: TResponseResult<T> = {
    status: status,
    isSuccess: isSuccess,
    message: currentMessage,
  }

  if (data !== undefined) {
    result.data = data
  }

  if (field !== undefined || status === 422) {
    result.field = field ?? undefined
  }

  res.status(status)
  res.statusMessage = currentMessage

  return res.json(result)
}

export const fileResponse = (res: Res, params: TFileResponseParams) => {
  const { buffer, filename, contentType, status = 200 } = params

  res.setHeader('Content-Type', contentType)
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  return res.status(status).send(buffer)
}