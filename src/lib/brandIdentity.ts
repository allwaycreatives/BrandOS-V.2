// The look of a brand: logos, colours and fonts. Saved as one BrandKitItem (type "identity"), no database change needed.
export type Identity = {
  logos: { url: string; name: string }[]
  colors: { hex: string; name: string }[]
  fonts: { name: string; role: 'Headings' | 'Body' | 'Accent' }[]
}

export const FONT_ROLES = ['Headings', 'Body', 'Accent'] as const
export const POPULAR_FONTS = ['Inter', 'Playfair Display', 'Montserrat', 'DM Sans', 'Cormorant Garamond', 'Poppins', 'Lora', 'Space Grotesk', 'Roboto', 'Open Sans', 'Raleway', 'Oswald', 'Bebas Neue', 'Work Sans', 'Nunito', 'Merriweather', 'Libre Baskerville', 'Archivo', 'Manrope', 'Syne']
const LIMITS = { logos: 8, colors: 16, fonts: 6 }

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
    .map((l) => ({ url: str((l as Record<string, unknown>)?.url, 600), name: str((l as Record<string, unknown>)?.name, 80) }))
    .filter((l) => /^https:\/\//i.test(l.url))
    .slice(0, LIMITS.logos)
  const colors = arr(o.colors)
    .map((c) => ({ hex: normalizeHex(str((c as Record<string, unknown>)?.hex, 9)) ?? '', name: str((c as Record<string, unknown>)?.name, 40) }))
    .filter((c) => c.hex)
    .slice(0, LIMITS.colors)
  const fonts = arr(o.fonts)
    .map((f) => {
      const r = (f as Record<string, unknown>)?.role
      return { name: str((f as Record<string, unknown>)?.name, 60).replace(/[^\w\s\-&.']/g, ''), role: (FONT_ROLES as readonly unknown[]).includes(r) ? (r as Identity['fonts'][number]['role']) : 'Body' }
    })
    .filter((f) => f.name)
    .slice(0, LIMITS.fonts)
  return { logos, colors, fonts }
}

export const isEmptyIdentity = (i: Identity) => !i.logos.length && !i.colors.length && !i.fonts.length

// Link that makes a font available in the browser (Google Fonts). Names are cleaned first.
export function fontHref(names: string[]) {
  const fams = names.map((n) => n.replace(/[^\w\s\-]/g, '').trim()).filter(Boolean)
  if (!fams.length) return null
  return `https://fonts.googleapis.com/css2?${fams.map((n) => `family=${encodeURIComponent(n).replace(/%20/g, '+')}:wght@400;600`).join('&')}&display=swap`
}
