export type TQrThemeKey = 'ocean' | 'coffee' | 'emerald' | 'sunset' | 'minimal' | 'gold' | null
export type TQrLayoutKey = 'classic' | 'banner' | 'landscape' | 'ticket' | 'frame' | 'sticker' | null

export type TQrTheme = {
  bgStart: string
  bgEnd: string
  circleTop: string
  circleTopOpacity: number
  circleBottom: string
  circleBottomOpacity: number
  accent: string
  titleColor: string
  subTextColor: string
  badgeBg: string
  badgeBgOpacity: number
  badgeTextColor: string
  borderColor: string
  borderOpacity: number
  qrBoxStroke?: string
}

export const qrThemes: Record<Exclude<TQrThemeKey, null>, TQrTheme> = {
  ocean: {
    bgStart: '#0f172a',
    bgEnd: '#1e3a8a',
    circleTop: '#ffffff',
    circleTopOpacity: 0.06,
    circleBottom: '#38bdf8',
    circleBottomOpacity: 0.08,
    accent: '#38bdf8',
    titleColor: '#ffffff',
    subTextColor: '#94a3b8',
    badgeBg: '#ffffff',
    badgeBgOpacity: 0.14,
    badgeTextColor: '#e2e8f0',
    borderColor: '#ffffff',
    borderOpacity: 0.15
  },
  coffee: {
    bgStart: '#2b1b12',
    bgEnd: '#5c3a21',
    circleTop: '#fde68a',
    circleTopOpacity: 0.08,
    circleBottom: '#d97706',
    circleBottomOpacity: 0.1,
    accent: '#f59e0b',
    titleColor: '#fffbeb',
    subTextColor: '#fcd34d',
    badgeBg: '#fef3c7',
    badgeBgOpacity: 0.15,
    badgeTextColor: '#fde68a',
    borderColor: '#fde68a',
    borderOpacity: 0.2
  },
  emerald: {
    bgStart: '#064e3b',
    bgEnd: '#0f766e',
    circleTop: '#ffffff',
    circleTopOpacity: 0.06,
    circleBottom: '#6ee7b7',
    circleBottomOpacity: 0.1,
    accent: '#34d399',
    titleColor: '#ffffff',
    subTextColor: '#a7f3d0',
    badgeBg: '#ffffff',
    badgeBgOpacity: 0.14,
    badgeTextColor: '#d1fae5',
    borderColor: '#ffffff',
    borderOpacity: 0.15
  },
  sunset: {
    bgStart: '#7c2d12',
    bgEnd: '#be123c',
    circleTop: '#fed7aa',
    circleTopOpacity: 0.09,
    circleBottom: '#fda4af',
    circleBottomOpacity: 0.1,
    accent: '#fbbf24',
    titleColor: '#ffffff',
    subTextColor: '#fecdd3',
    badgeBg: '#ffffff',
    badgeBgOpacity: 0.16,
    badgeTextColor: '#ffe4e6',
    borderColor: '#ffffff',
    borderOpacity: 0.18
  },
  minimal: {
    bgStart: '#ffffff',
    bgEnd: '#f1f5f9',
    circleTop: '#0f172a',
    circleTopOpacity: 0.03,
    circleBottom: '#3b82f6',
    circleBottomOpacity: 0.06,
    accent: '#0f172a',
    titleColor: '#0f172a',
    subTextColor: '#64748b',
    badgeBg: '#0f172a',
    badgeBgOpacity: 0.08,
    badgeTextColor: '#334155',
    borderColor: '#cbd5e1',
    borderOpacity: 0.9,
    qrBoxStroke: '#e2e8f0'
  },
  gold: {
    bgStart: '#18181b',
    bgEnd: '#27272a',
    circleTop: '#fbbf24',
    circleTopOpacity: 0.07,
    circleBottom: '#f59e0b',
    circleBottomOpacity: 0.06,
    accent: '#eab308',
    titleColor: '#fef08a',
    subTextColor: '#a1a1aa',
    badgeBg: '#eab308',
    badgeBgOpacity: 0.16,
    badgeTextColor: '#fef9c3',
    borderColor: '#eab308',
    borderOpacity: 0.3
  }
}

export const escapeXml = (str: string) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export const formatDomain = (url: string): string => {
  try {
    return new URL(url).host
  } catch {
    return url.replace(/^https?:\/\//, '').replace(/\/.*$/, '')
  }
}

export type TQrLayoutConfig = {
  cardWidth: number
  cardHeight: number
  qrSize: number
  qrX: number
  qrY: number
  svg: string
}

type TBuildCardParams = {
  tableName: string
  domainFe: string
  showDomain?: boolean
  showSeat?: boolean
  maxSeat?: number | null
  theme?: TQrThemeKey | string | null
  layout?: TQrLayoutKey | string | null
}

// =======================================================
// HELPER untuk layout ticket, frame, sticker
// =======================================================
type TExtraCtx = {
  t: TQrTheme
  safeTitle: string
  safeDomain: string
  seatText: string
}

const FONT = 'font-family="Arial, Helvetica, sans-serif"'

// Kecilkan font kalau teks panjang agar tidak keluar kartu
const fitFont = (value: string, base: number, maxWidth: number) =>
  Math.min(base, Math.floor(maxWidth / (Math.max(value.length, 1) * 0.6)))

const centerText = (
  y: number,
  size: number,
  fill: string,
  value: string,
  weight = 400
) =>
  `<text x="300" y="${y}" text-anchor="middle" ${FONT} font-size="${size}" font-weight="${weight}" fill="${fill}">${value}</text>`

const bgGradient = (t: TQrTheme) => `
  <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="${t.bgStart}" />
    <stop offset="100%" stop-color="${t.bgEnd}" />
  </linearGradient>`

const wrapSvg = (width: number, height: number, body: string) =>
  `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`

const qrBox = (t: TQrTheme, x: number, y: number, size: number, pad: number) =>
  `<rect x="${x - pad}" y="${y - pad}" width="${size + pad * 2}" height="${size + pad * 2}" rx="20" fill="#ffffff" ${t.qrBoxStroke ? `stroke="${t.qrBoxStroke}" stroke-width="2"` : ''
  } />`

// =======================================================
// LAYOUT 4: TICKET (Seperti tiket, ada garis sobek)
// =======================================================
function buildTicketCard({ t, safeTitle, safeDomain, seatText }: TExtraCtx): TQrLayoutConfig {
  const cardWidth = 600
  const cardHeight = 860
  const qrSize = 420
  const qrX = 90
  const qrY = 110
  const cut = 610 // posisi garis sobek

  const shape = `M28 0 H572 Q600 0 600 28 V${cut - 28} A28 28 0 0 0 600 ${cut + 28}
    V832 Q600 860 572 860 H28 Q0 860 0 832 V${cut + 28} A28 28 0 0 0 0 ${cut - 28}
    V28 Q0 0 28 0 Z`

  const svg = wrapSvg(cardWidth, cardHeight, `
    <defs>${bgGradient(t)}</defs>
    <path d="${shape}" fill="url(#bgGrad)" stroke="${t.borderColor}" stroke-opacity="${t.borderOpacity}" stroke-width="3" />
    ${centerText(60, 24, t.subTextColor, safeDomain, 600)}
    ${qrBox(t, qrX, qrY, qrSize, 18)}
    <line x1="48" y1="${cut}" x2="552" y2="${cut}" stroke="${t.accent}" stroke-width="3" stroke-dasharray="2 14" stroke-linecap="round" />
    ${centerText(710, fitFont(safeTitle, 68, 520), t.titleColor, safeTitle, 700)}
    ${seatText ? centerText(762, 24, t.badgeTextColor, seatText, 600) : ''}
    ${centerText(820, 20, t.subTextColor, 'Scan to order')}
  `)

  return { cardWidth, cardHeight, qrSize, qrX, qrY, svg }
}

function buildFrameCard({ t, safeTitle, safeDomain, seatText }: TExtraCtx): TQrLayoutConfig {
  const cardWidth = 600
  const cardHeight = 800
  const qrSize = 390
  const qrX = 105
  const qrY = 230

  const left = qrX - 44
  const right = qrX + qrSize + 44
  const top = qrY - 44
  const bottom = qrY + qrSize + 44
  const corners = [
    `M${left} ${top + 56} V${top} H${left + 56}`,
    `M${right - 56} ${top} H${right} V${top + 56}`,
    `M${right} ${bottom - 56} V${bottom} H${right - 56}`,
    `M${left + 56} ${bottom} H${left} V${bottom - 56}`
  ].join(' ')

  const svg = wrapSvg(cardWidth, cardHeight, `
    <defs>${bgGradient(t)}</defs>
    <rect x="1.5" y="1.5" width="597" height="797" rx="28" fill="url(#bgGrad)" stroke="${t.borderColor}" stroke-opacity="${t.borderOpacity}" stroke-width="3" />
    ${centerText(108, fitFont(safeTitle, 72, 520), t.titleColor, safeTitle, 700)}
    ${seatText ? centerText(148, 22, t.subTextColor, seatText, 600) : ''}
    ${qrBox(t, qrX, qrY, qrSize, 16)}
    <path d="${corners}" fill="none" stroke="${t.accent}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
    ${centerText(720, 28, t.titleColor, 'Scan to order', 700)}
    ${centerText(758, 20, t.subTextColor, safeDomain)}
  `)

  return { cardWidth, cardHeight, qrSize, qrX, qrY, svg }
}

function buildStickerCard({ t, safeTitle, safeDomain, seatText }: TExtraCtx): TQrLayoutConfig {
  const cardWidth = 600
  const cardHeight = 600
  const qrSize = 360
  const qrX = 120
  const qrY = 108
  const title = seatText ? `${safeTitle} (${seatText})` : safeTitle

  const svg = wrapSvg(cardWidth, cardHeight, `
    <defs>${bgGradient(t)}</defs>
    <rect x="1.5" y="1.5" width="597" height="597" rx="64" fill="url(#bgGrad)" stroke="${t.borderColor}" stroke-opacity="${t.borderOpacity}" stroke-width="3" />
    ${centerText(62, 26, t.titleColor, 'Scan to order', 700)}
    ${qrBox(t, qrX, qrY, qrSize, 16)}
    ${centerText(534, fitFont(title, 40, 500), t.titleColor, title, 700)}
    ${centerText(570, 18, t.subTextColor, safeDomain)}
  `)

  return { cardWidth, cardHeight, qrSize, qrX, qrY, svg }
}

export function buildTableQrCard(params: TBuildCardParams): TQrLayoutConfig {
  const {
    tableName,
    domainFe,
    showDomain = true,
    showSeat = true,
    maxSeat,
    theme = 'ocean',
    layout = 'classic'
  } = params

  const t = (theme && qrThemes[theme as Exclude<TQrThemeKey, null>]) || qrThemes.ocean
  const safeTitle = escapeXml(tableName)
  const safeDomain = !showDomain ? '' : escapeXml(formatDomain(domainFe))
  const hasSeat = !showSeat ? false : typeof maxSeat === 'number' && maxSeat > 0
  const seatText = hasSeat ? `Max ${maxSeat} Seats` : ''
  const qrStroke = t.qrBoxStroke ? `stroke="${t.qrBoxStroke}" stroke-width="2"` : ''

  const extraCtx: TExtraCtx = { t, safeTitle, safeDomain, seatText }
  if (layout === 'ticket') return buildTicketCard(extraCtx)
  if (layout === 'frame') return buildFrameCard(extraCtx)
  if (layout === 'sticker') return buildStickerCard(extraCtx)

  if (layout !== 'banner' && layout !== 'landscape') {
    const cardWidth = 600
    const cardHeight = 800
    const qrSize = 440
    const qrX = Math.round((cardWidth - qrSize) / 2)
    const qrY = 105

    const titleY = hasSeat ? 630 : 660
    const seatBadge = hasSeat
      ? `
        <rect x="${cardWidth / 2 - 90}" y="660" width="180" height="42" rx="21" fill="${t.badgeBg}" fill-opacity="${t.badgeBgOpacity}" />
        <text x="${cardWidth / 2}" y="689" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="600" fill="${t.badgeTextColor}">${escapeXml(seatText)}</text>
      `
      : ''

    const svg = `
      <svg width="${cardWidth}" height="${cardHeight}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${t.bgStart}" />
            <stop offset="100%" stop-color="${t.bgEnd}" />
          </linearGradient>
          <clipPath id="cardClip">
            <rect width="${cardWidth}" height="${cardHeight}" rx="28" />
          </clipPath>
        </defs>
        <g clip-path="url(#cardClip)">
          <rect width="${cardWidth}" height="${cardHeight}" fill="url(#bgGrad)" />
          <circle cx="520" cy="60" r="140" fill="${t.circleTop}" fill-opacity="${t.circleTopOpacity}" />
          <circle cx="60" cy="740" r="160" fill="${t.circleBottom}" fill-opacity="${t.circleBottomOpacity}" />

          <text x="${cardWidth / 2}" y="62" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="600" fill="${t.subTextColor}">${safeDomain}</text>

          <rect x="${qrX - 18}" y="${qrY - 18}" width="${qrSize + 36}" height="${qrSize + 36}" rx="20" fill="#ffffff" ${qrStroke} />

          <rect x="${cardWidth / 2 - 40}" y="582" width="80" height="4" rx="2" fill="${t.accent}" />

          <text x="${cardWidth / 2}" y="${titleY}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="44" font-weight="bold" fill="${t.titleColor}">${safeTitle}</text>

          ${seatBadge}

          <text x="${cardWidth / 2}" y="758" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="18" fill="${t.subTextColor}">Scan to order</text>
        </g>
        <rect width="${cardWidth}" height="${cardHeight}" rx="28" fill="none" stroke="${t.borderColor}" stroke-opacity="${t.borderOpacity}" stroke-width="3" />
      </svg>
    `
    return { cardWidth, cardHeight, qrSize, qrX, qrY, svg }
  }

  // =======================================================
  // LAYOUT 2: BANNER (Header berwarna, area QR terang bersih)
  // =======================================================
  if (layout === 'banner') {
    const cardWidth = 600
    const cardHeight = 800
    const qrSize = 420
    const qrX = Math.round((cardWidth - qrSize) / 2)
    const qrY = 205

    const titleY = hasSeat ? 705 : 725
    const seatEl = hasSeat
      ? `<text x="${cardWidth / 2}" y="750" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="600" fill="#64748b">${escapeXml(seatText)}</text>`
      : ''

    const svg = `
      <svg width="${cardWidth}" height="${cardHeight}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="${t.bgStart}" />
            <stop offset="100%" stop-color="${t.bgEnd}" />
          </linearGradient>
          <clipPath id="cardClip">
            <rect width="${cardWidth}" height="${cardHeight}" rx="28" />
          </clipPath>
        </defs>
        <g clip-path="url(#cardClip)">
          <rect width="${cardWidth}" height="${cardHeight}" fill="#ffffff" />

          <rect width="${cardWidth}" height="150" fill="url(#bgGrad)" />
          <circle cx="540" cy="30" r="95" fill="${t.circleTop}" fill-opacity="${t.circleTopOpacity}" />
          <text x="${cardWidth / 2}" y="72" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="22" fill="${t.subTextColor}">${safeDomain}</text>
          <text x="${cardWidth / 2}" y="114" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="bold" fill="${t.titleColor}">SCAN TO ORDER</text>

          <rect x="${qrX - 18}" y="${qrY - 18}" width="${qrSize + 36}" height="${qrSize + 36}" rx="20" fill="#ffffff" stroke="#e2e8f0" stroke-width="3" />

          <text x="${cardWidth / 2}" y="${titleY}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="44" font-weight="bold" fill="#0f172a">${safeTitle}</text>
          ${seatEl}
        </g>
        <rect width="${cardWidth}" height="${cardHeight}" rx="28" fill="none" stroke="#cbd5e1" stroke-width="3" />
      </svg>
    `
    return { cardWidth, cardHeight, qrSize, qrX, qrY, svg }
  }

  // =======================================================
  // LAYOUT 3: LANDSCAPE (Horizontal, QR kiri, Info kanan)
  // =======================================================
  const cardWidth = 900
  const cardHeight = 460
  const qrSize = 340
  const qrX = 60
  const qrY = Math.round((cardHeight - qrSize) / 2)

  const infoX = 465
  const titleY = hasSeat ? 225 : 245
  const seatBadge = hasSeat
    ? `
      <rect x="${infoX}" y="255" width="190" height="44" rx="22" fill="${t.badgeBg}" fill-opacity="${t.badgeBgOpacity}" />
      <text x="${infoX + 95}" y="285" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="600" fill="${t.badgeTextColor}">${escapeXml(seatText)}</text>
    `
    : ''

  const svg = `
    <svg width="${cardWidth}" height="${cardHeight}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${t.bgStart}" />
          <stop offset="100%" stop-color="${t.bgEnd}" />
        </linearGradient>
        <clipPath id="cardClip">
          <rect width="${cardWidth}" height="${cardHeight}" rx="28" />
        </clipPath>
      </defs>
      <g clip-path="url(#cardClip)">
        <rect width="${cardWidth}" height="${cardHeight}" fill="url(#bgGrad)" />
        <circle cx="840" cy="40" r="150" fill="${t.circleTop}" fill-opacity="${t.circleTopOpacity}" />
        <circle cx="520" cy="440" r="130" fill="${t.circleBottom}" fill-opacity="${t.circleBottomOpacity}" />

        <rect x="${qrX - 16}" y="${qrY - 16}" width="${qrSize + 32}" height="${qrSize + 32}" rx="20" fill="#ffffff" ${qrStroke} />

        <text x="${infoX}" y="128" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="600" fill="${t.subTextColor}">${safeDomain}</text>
        <rect x="${infoX}" y="152" width="70" height="4" rx="2" fill="${t.accent}" />
        <text x="${infoX}" y="${titleY}" font-family="Arial, Helvetica, sans-serif" font-size="48" font-weight="bold" fill="${t.titleColor}">${safeTitle}</text>

        ${seatBadge}

        <text x="${infoX}" y="388" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="${t.subTextColor}">Scan to order</text>
      </g>
      <rect width="${cardWidth}" height="${cardHeight}" rx="28" fill="none" stroke="${t.borderColor}" stroke-opacity="${t.borderOpacity}" stroke-width="3" />
    </svg>
  `
  return { cardWidth, cardHeight, qrSize, qrX, qrY, svg }
}