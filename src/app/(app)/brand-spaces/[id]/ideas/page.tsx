import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { assertBrandSpaceAccess } from '@/lib/auth'
import { brandColor } from '@/lib/brandColor'
import IdeaList from '@/components/IdeaList'
import { dashSerif } from '@/components/dashboard/dashFont'

export default async function BrandIdeasPage({ params }: { params: { id: string } }) {
  const access = await assertBrandSpaceAccess(params.id)
  if (!access || access.role === 'client') notFound()
  const { brandSpace } = access

  // The company above this brand, if there is one and the person may add ideas to it.
  const parentAccess = brandSpace.parentId ? await assertBrandSpaceAccess(brandSpace.parentId) : null
  const parent = parentAccess && parentAccess.role !== 'client' ? parentAccess.brandSpace : null

  const ideas = await db.idea.findMany({ where: { brandSpaceId: params.id, status: 'open' }, orderBy: { createdAt: 'desc' } }).catch(() => [])

  return (
    <div className={`dash ${dashSerif.variable}`} style={{ '--glow': brandColor(brandSpace.name) } as React.CSSProperties}>
      <div className="dash-glow" aria-hidden="true" />
      <header style={{ margin: '12px 0 40px' }}>
        <Link href={`/brand-spaces/${params.id}`} style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
          ← {brandSpace.name}
        </Link>
        <h1 className="dash-title" style={{ marginTop: 16 }}>Ideas</h1>
        <p className="dash-sub">Park ideas for {brandSpace.name}. Turn the good ones into a post, campaign or project.</p>
      </header>
      <IdeaList ideas={ideas} brands={[
          { id: brandSpace.id, name: brandSpace.name, color: brandColor(brandSpace.name), parentId: parent ? parent.id : null },
          ...(parent ? [{ id: parent.id, name: parent.name, color: brandColor(parent.name) }] : []),
        ]} fixedBrandId={params.id} />
    </div>
  )
}
