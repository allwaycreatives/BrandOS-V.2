import { db } from '@/lib/db'
import { getOrCreateCurrentUser } from '@/lib/auth'
import { getUserBrands } from '@/lib/brands'
import IdeaList from '@/components/IdeaList'
import { dashSerif } from '@/components/dashboard/dashFont'

export default async function AllIdeasPage() {
  const { user, organizationId } = await getOrCreateCurrentUser()
  const brands = (await getUserBrands(user.id, organizationId)).filter((b) => b.role !== 'client')
  const ideas = brands.length
    ? await db.idea.findMany({ where: { brandSpaceId: { in: brands.map((b) => b.id) }, status: 'open' }, orderBy: { createdAt: 'desc' } }).catch(() => [])
    : []

  return (
    <div className={`dash ${dashSerif.variable}`}>
      <div className="dash-glow" aria-hidden="true" />
      <header style={{ margin: '12px 0 40px' }}>
        <h1 className="dash-title">Ideas</h1>
        <p className="dash-sub">Park an idea the moment you have it. When it is ready, turn it into a post, campaign or project.</p>
      </header>
      <IdeaList ideas={ideas} brands={brands} />
    </div>
  )
}
