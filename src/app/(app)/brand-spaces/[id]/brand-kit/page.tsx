import { db } from '@/lib/db'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { assertBrandSpaceAccess } from '@/lib/auth'
import GenerateButton from './GenerateButton'
import OptionButton from './OptionButton'
import PlatformPriority from './PlatformPriority'
import IdentityEditor from './IdentityEditor'
import { cleanIdentity, normalizeHex, POPULAR_FONTS } from '@/lib/brandIdentity'

function safeContent(contentJson: unknown): { bio: string; tagline: string; profilePicture: string; highlights?: string[] } {
  const obj = (contentJson && typeof contentJson === 'object' ? contentJson : {}) as Record<string, unknown>
  return {
    bio: typeof obj.bio === 'string' ? obj.bio : '',
    tagline: typeof obj.tagline === 'string' ? obj.tagline : '',
    profilePicture: typeof obj.profilePicture === 'string' ? obj.profilePicture : '',
    highlights: Array.isArray(obj.highlights) ? obj.highlights.filter((h): h is string => typeof h === 'string') : undefined,
  }
}

export default async function BrandKitPage({ params, searchParams }: { params: { id: string }; searchParams?: { tab?: string } }) {
  const access = await assertBrandSpaceAccess(params.id)
  if (!access || access.role !== 'agency') notFound()
  const { brandSpace } = access

  const discoveryResponse = await db.discoveryResponse
    .findFirst({ where: { brandSpaceId: params.id }, orderBy: { submittedAt: 'desc' } })
    .catch(() => null)

  const items = await db.brandKitItem
    .findMany({ where: { brandSpaceId: params.id, type: 'platform_kit' }, orderBy: { generatedAt: 'desc' } })
    .catch(() => [])

  const tab = searchParams?.tab === 'platforms' ? 'platforms' : 'look'
  const identityRow = await db.brandKitItem.findFirst({ where: { brandSpaceId: params.id, type: 'identity' } }).catch(() => null)
  const identity = cleanIdentity(identityRow?.contentJson)
  // Things already on this brand's boards, offered as one-tap suggestions.
  const cards = tab === 'look'
    ? await db.boardCard.findMany({ where: { board: { brandSpaceId: params.id }, type: { in: ['color', 'image', 'note', 'heading'] } }, select: { type: true, content: true }, take: 600 }).catch(() => [])
    : []
  const sugColors: { hex: string; name: string }[] = []
  const sugLogos: string[] = []
  const text = []
  for (const c of cards) {
    if (c.type === 'color') {
      const [h = '', role = '', , name = ''] = c.content.split('|')
      const hex = normalizeHex(h)
      if (hex && !sugColors.some((x) => x.hex === hex)) sugColors.push({ hex, name: name || role })
    } else if (c.type === 'image') {
      if (/^https:\/\//i.test(c.content) && !sugLogos.includes(c.content)) sugLogos.push(c.content)
    } else text.push(c.content)
  }
  const blob = text.join('\n').toLowerCase()
  const sugFonts = POPULAR_FONTS.filter((f) => new RegExp(`(^|[^a-z])${f.toLowerCase()}([^a-z]|$)`).test(blob))

  const answers = (discoveryResponse?.answersJson as Record<string, unknown>) || {}
  const discoveredPlatforms = Array.isArray(answers.platforms) ? (answers.platforms as string[]) : []

  const savedPriority = Array.isArray(brandSpace!.platformPriority) ? (brandSpace!.platformPriority as string[]) : []
  const priorityOrder = savedPriority.length > 0
    ? savedPriority
    : discoveredPlatforms

  const itemsByPlatform = new Map<string, typeof items>()
  for (const item of items) {
    if (!item.platform) continue
    const list = itemsByPlatform.get(item.platform) || []
    list.push(item)
    itemsByPlatform.set(item.platform, list)
  }

  const base = `/brand-spaces/${params.id}/brand-kit`

  return (
    <div style={{ maxWidth: 1100 }}>
      <Link href={`/brand-spaces/${params.id}`} style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
        ← {brandSpace!.name}
      </Link>

      <h1 className="topbar-greeting" style={{ marginTop: 8 }}>Brand Kit</h1>
      <p className="topbar-sub" style={{ marginBottom: 28 }}>The look of {brandSpace!.name} in one place: logo, colours and fonts.</p>

      <div className="qc-tabs" role="tablist">
        <Link href={base} role="tab" aria-selected={tab === 'look'} className={`qc-tab${tab === 'look' ? ' on' : ''}`}>Look</Link>
        <Link href={`${base}?tab=platforms`} role="tab" aria-selected={tab === 'platforms'} className={`qc-tab${tab === 'platforms' ? ' on' : ''}`}>Platforms</Link>
      </div>

      {tab === 'look' ? (
        <IdentityEditor brandSpaceId={params.id} initial={identity} suggestions={{ colors: sugColors, logos: sugLogos, fonts: sugFonts }} />
      ) : !discoveryResponse ? (
        <div className="card-empty">
          Complete discovery for this brand first. Platforms needs those answers to work from.
        </div>
      ) : (
        <>
          <p className="topbar-sub" style={{ marginBottom: 16 }}>A bio, tagline and profile picture idea for each platform. Pick your favourite.</p>
          <GenerateButton brandSpaceId={params.id} />

          {priorityOrder.length > 1 && (
            <div style={{ marginTop: 24, maxWidth: 420 }}>
              <PlatformPriority brandSpaceId={params.id} initialOrder={priorityOrder} />
            </div>
          )}

          {priorityOrder.map((platform) => {
            const platformItems = itemsByPlatform.get(platform) || []
            if (platformItems.length === 0) return null

            return (
              <div key={platform} className="dash-section" style={{ marginTop: 28 }}>
                <div className="dash-h"><h2>{platform}</h2></div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 10 }}>
                  {platformItems.map((item) => (
                    <OptionButton
                      key={item.id}
                      brandSpaceId={params.id}
                      itemId={item.id}
                      platform={platform}
                      content={safeContent(item.contentJson)}
                      isSelected={item.isSelected}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </>
      )}
    </div>
  )
}
