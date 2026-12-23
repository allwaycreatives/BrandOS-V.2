import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { assertBrandSpaceAccess } from '@/lib/auth'
import { cleanIdentity, type Identity } from '@/lib/brandIdentity'
import { ZipWriter } from '@/lib/zipStream'

// "Download kit": a zip with the brand's logos, uploaded font files and a plain text list of colours and fonts.
export const runtime = 'nodejs'
export const maxDuration = 30

const safe = (s: string) => s.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60)
// Only our own file storage is fetched, never a link someone typed in.
const ours = (u: string) => {
  try { return new URL(u).hostname.endsWith('.public.blob.vercel-storage.com') } catch { return false }
}
const ext = (u: string, type: string | null) => {
  const fromUrl = (u.split('?')[0].split('.').pop() || '').toLowerCase()
  if (/^[a-z0-9]{2,5}$/.test(fromUrl)) return fromUrl
  return type?.includes('svg') ? 'svg' : type?.includes('png') ? 'png' : type?.includes('webp') ? 'webp' : 'jpg'
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const access = await assertBrandSpaceAccess(params.id)
  if (!access) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 })
  const row = await db.brandKitItem.findFirst({ where: { brandSpaceId: params.id, type: 'identity' } })
  const id: Identity = cleanIdentity(row?.contentJson)
  const brandName = access.brandSpace?.name ?? 'Brand'

  const lines: string[] = [`${brandName}: brand kit`, '', 'COLOURS']
  id.colors.forEach((c) => lines.push(`${c.name || 'Colour'}: ${c.hex.toUpperCase()}`))
  lines.push('', 'FONTS')
  id.fonts.forEach((f) => lines.push(`${f.name} (${f.role})${f.url ? ', file included' : ''}`))
  const skipped: string[] = []

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const zip = new ZipWriter((chunk) => controller.enqueue(chunk))
        const add = async (name: string, url: string) => {
          if (!ours(url)) { skipped.push(`${name}: ${url}`); return }
          const res = await fetch(url).catch(() => null)
          if (!res || !res.ok || !res.body) { skipped.push(`${name}: ${url}`); return }
          await zip.addFile(`${name}.${ext(url, res.headers.get("content-type"))}`, res.body)
        }
        for (const [i, l] of id.logos.entries()) await add(`logos/${safe(`${l.kind}-${l.name || i + 1}`) || `logo-${i + 1}`}`, l.url)
        for (const f of id.fonts) if (f.url) await add(`fonts/${safe(f.name) || 'font'}`, f.url)
        if (skipped.length) lines.push('', 'LINKS (could not be added to the zip)', ...skipped)
        const text = new TextEncoder().encode(lines.join('\n') + '\n')
        await zip.addFile('brand-kit.txt', new Blob([text]).stream())
        await zip.finish()
        controller.close()
      } catch (e) {
        controller.error(e)
      }
    },
  })
  return new Response(stream, {
    headers: { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${safe(brandName) || 'brand'}-brand-kit.zip"`, 'Cache-Control': 'no-store' },
  })
}
