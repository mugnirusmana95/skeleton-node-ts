import { randomInt } from 'crypto'

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export function randomCode(length = 4): string {
  let result = ''
  for (let i = 0; i < length; i++) result += CHARS[randomInt(CHARS.length)]
  return result
}

export function getDatePrefix(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric', // <-- diubah dari '2-digit'
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date)

  const get = (type: string) => parts.find((p) => p.type === type)!.value
  return `INV/${get('year')}${get('month')}${get('day')}`
}