// The look of a brand: logos, colours and fonts. Saved as one BrandKitItem (type "identity"), no database change needed.
export type Identity = {
  logos: { url: string; name: string; kind: LogoKind }[]
  colors: { hex: string; name: string }[]
  fonts: { name: string; role: 'Headings' | 'Body' | 'Accent'; url?: string }[] // url is set when the font was uploaded as a file
}

export const LOGO_KINDS = ['Main', 'Icon', 'Wordmark', 'Alternate'] as const
export type LogoKind = (typeof LOGO_KINDS)[number]
const SAFE_URL = /^https:\/\/[^\s"'()<>\\]+$/i

export const FONT_ROLES = ['Headings', 'Body', 'Accent'] as const
export const POPULAR_FONTS = ['Inter', 'Playfair Display', 'Montserrat', 'DM Sans', 'Cormorant Garamond', 'Poppins', 'Lora', 'Space Grotesk', 'Roboto', 'Open Sans', 'Raleway', 'Oswald', 'Bebas Neue', 'Work Sans', 'Nunito', 'Merriweather', 'Libre Baskerville', 'Archivo', 'Manrope', 'Syne']
export const LIMITS = { logos: 12, colors: 16, fonts: 6 }

export function normalizeHex(raw: string): string | null {
  let v = String(raw ?? '').trim()
  if (!v.startsWith('#')) v = `#${v}`
  if (/^#[0-9a-f]{3}$/i.test(v)) v = `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`
  return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null
}

export const emptyIdentity = (): Identity => ({ logos: [], colors: [], fonts: [] })

// Accepts anything (the database, the browser) and returns something safe to store and show.
export function cleanIdentity(raw: unknown): Identity {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const arr = (v: unknown) => (Array.isArray(v) ? v : [])
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
  const logos = arr(o.logos)
    .map((l, i) => {
      const k = (l as Record<string, unknown>)?.kind
      return { url: str((l as Record<string, unknown>)?.url, 600), name: str((l as Record<string, unknown>)?.name, 80), kind: ((LOGO_KINDS as readonly unknown[]).includes(k) ? k : i === 0 ? 'Main' : 'Alternate') as LogoKind }
    })
    .filter((l) => SAFE_URL.test(l.url))
    .slice(0, LIMITS.logos)
  const colors = arr(o.colors)
    .map((c) => ({ hex: normalizeHex(str((c as Record<string, unknown>)?.hex, 9)) ?? '', name: str((c as Record<string, unknown>)?.name, 40) }))
    .filter((c) => c.hex)
    .slice(0, LIMITS.colors)
  const fonts = arr(o.fonts)
    .map((f) => {
      const r = (f as Record<string, unknown>)?.role
      const url = str((f as Record<string, unknown>)?.url, 600)
      return { name: str((f as Record<string, unknown>)?.name, 60).replace(/[^\w\s\-&.]/g, ''), role: (FONT_ROLES as readonly unknown[]).includes(r) ? (r as Identity['fonts'][number]['role']) : 'Body', ...(SAFE_URL.test(url) ? { url } : {}) }
    })
    .filter((f) => f.name)
    .slice(0, LIMITS.fonts)
  return { logos, colors, fonts }
}

export const isEmptyIdentity = (i: Identity) => !i.logos.length && !i.colors.length && !i.fonts.length

export const FONT_FILE_TYPES: Record<string, string> = { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf' }
const FORMAT: Record<string, string> = { woff2: 'woff2', woff: 'woff', ttf: 'truetype', otf: 'opentype' }

// @font-face rules for fonts that were uploaded as files. Values are cleaned when saved, so they are safe to print.
export function fontFaceCss(fonts: Identity['fonts']) {
  return fonts
    .filter((f) => f.url)
    .map((f) => {
      const ext = (f.url!.split('?')[0].split('.').pop() || '').toLowerCase()
      return `@font-face{font-family:'${f.name}';src:url('${f.url}')${FORMAT[ext] ? ` format('${FORMAT[ext]}')` : ''};font-display:swap}`
    })
    .join('')
}

// Link that makes a font available in the browser (Google Fonts). Names are cleaned first.
export function fontHref(names: string[]) { // pass only fonts that are not uploaded files
  const fams = names.map((n) => n.replace(/[^\w\s\-]/g, '').trim()).filter(Boolean)
  if (!fams.length) return null
  return `https://fonts.googleapis.com/css2?${fams.map((n) => `family=${encodeURIComponent(n).replace(/%20/g, '+')}:wght@400;600`).join('&')}&display=swap`
}
