import { db } from '@/lib/db'
import { unlockCookieName, unlockCookieValue } from '@/lib/gallery'
import { streamDriveFile } from '@/lib/driveStream'
import { bytesLast30Days, countBytes, levelFor, recordBytes } from '@/lib/usage'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 300 // the longest a free Vercel plan allows; big files are fetched in pieces by the page

const text = (status: number, message: string) => new Response(message, { status, headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' } })

// Serves a gallery file from the owner's Google Drive, but only under the gallery's own rules:
// published, not expired, passcode entered, downloads allowed. The Drive files themselves stay private.
export async function GET(
  request: Request,
  props: { params: Promise<{ token: string; itemId: string }> }
) {
  const params = await props.params;
  const url = new URL(request.url)
  const variant = url.searchParams.get('v') || 'o' // o = original, w = viewing copy, t = small preview
  const asDownload = url.searchParams.get('dl') === '1'

  const gallery = await db.gallery.findUnique({ where: { shareToken: params.token }, include: { driveConnection: true } }).catch(() => null)
  if (!gallery || !gallery.published || gallery.storage !== 'drive' || !gallery.driveConnection) return text(404, 'Not found')
  if (gallery.expiresAt && Date.now() > gallery.expiresAt.getTime() + 12 * 3600 * 1000) return text(410, 'This gallery has expired')
  if (gallery.passcodeHash) {
    const cookie = request.headers.get('cookie')?.split(/;\s*/).find((c) => c.startsWith(unlockCookieName(gallery.shareToken) + '='))?.split('=')[1]
    if (cookie !== unlockCookieValue(gallery.shareToken, gallery.passcodeHash)) return text(403, 'Passcode needed')
  }

  const item = await db.galleryItem.findUnique({ where: { id: params.itemId } }).catch(() => null)
  if (!item || item.galleryId !== gallery.id) return text(404, 'Not found')

  const fileId = variant === 't' ? item.driveThumbId : variant === 'w' ? item.driveWebId : item.driveFileId
  if (!fileId) return text(404, 'Not found')
  if (variant === 'o' && !gallery.allowDownload && (asDownload || item.kind !== 'video')) return text(403, 'Downloads are turned off for this gallery')

  // Videos are cached only in the viewer's own browser (so playback can buffer and seek smoothly); other originals are not cached at all.
  const cacheControl = item.kind === 'video' && variant !== 't' ? 'private, max-age=3600' : variant === 'o' ? 'private, no-store' : gallery.passcodeHash ? 'private, max-age=3600' : 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=86400' // previews are cached for a day, so repeat views cost nothing

  // Safety switch: near the monthly limit, big files (originals, downloads, videos) pause so the whole app stays online. Previews keep working.
  const isBig = variant === 'o' || (item.kind === 'video' && variant !== 't')
  if (isBig && levelFor(await bytesLast30Days()) === 'high') {
    return new Response('Downloads are paused for a little while to keep this site online. Please try again later.', { status: 503, headers: { 'content-type': 'text/plain', 'cache-control': 'no-store', 'retry-after': '3600' } })
  }

  const res = await streamDriveFile(gallery.driveConnection, fileId, request, {
    // previews keep Drive's own type (jpeg/webp); originals use the type we recorded when they were uploaded
    contentType: variant === 'o' ? item.contentType || 'application/octet-stream' : '',
    cacheControl,
    downloadName: variant === 'o' && asDownload ? item.name : undefined,
  })
  if (!res.body || res.status >= 300) return res
  return new Response(countBytes(res.body, recordBytes), { status: res.status, headers: res.headers })
}
