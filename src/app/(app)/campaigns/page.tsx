import { db } from '@/lib/db'
import { getOrCreateCurrentUser } from '@/lib/auth'
import { getUserBrands } from '@/lib/brands'
import { getCampaignProgress } from '@/lib/campaigns'
import { createCampaign } from '../brand-spaces/[id]/campaigns/actions'
import CampaignCard from '@/components/CampaignCard'
import { dashSerif } from '@/components/dashboard/dashFont'

const ORDER = ['live', 'planning', 'done']
const HEADING: Record<string, string> = { live: 'Live', planning: 'Planning', done: 'Done' }

export default async function AllCampaignsPage() {
  const { user, organizationId } = await getOrCreateCurrentUser()
  const brands = (await getUserBrands(user.id, organizationId)).filter((b) => b.role !== 'client')
  const brandById = new Map(brands.map((b) => [b.id, b]))

  const campaigns = brands.length
    ? await db.campaign.findMany({ where: { brandSpaceId: { in: brands.map((b) => b.id) } }, orderBy: { createdAt: 'desc' } }).catch(() => [])
    : []
  const progress = await getCampaignProgress(campaigns.map((c) => c.id))

  return (
    <div className={`dash ${dashSerif.variable}`}>
      <div className="dash-glow" aria-hidden="true" />
      <header style={{ margin: '12px 0 40px' }}>
        <h1 className="dash-title">Campaigns</h1>
        <p className="dash-sub">Every campaign across your brands, from idea to posted.</p>
      </header>

      {brands.length > 0 ? (
        <form action={createCampaign} className="new-row" style={{ marginBottom: 56 }}>
          <input name="name" required placeholder="New campaign, e.g. Summer launch" style={{ flex: 1, minWidth: 220 }} />
          <select name="brandSpaceId" defaultValue={brands[0].id}>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <button className="primary" type="submit">Create campaign</button>
        </form>
      ) : (
        <div className="card-empty" style={{ marginBottom: 24 }}>Create a brand first, then plan campaigns for it.</div>
      )}

      {brands.length > 0 && campaigns.length === 0 && (
        <div className="card-empty">No campaigns yet. Create your first one above, or start from a saved template.</div>
      )}

      {ORDER.map((status) => {
        const list = campaigns.filter((c) => c.status === status)
        if (list.length === 0) return null
        return (
          <section key={status} className="dash-section">
            <div className="dash-h">
              <h2>{HEADING[status]}</h2>
              <span className="dash-count">{list.length} {list.length === 1 ? 'campaign' : 'campaigns'}</span>
            </div>
            <div className="proj-grid">
              {list.map((c) => (
                <CampaignCard key={c.id} campaign={c} brand={brandById.get(c.brandSpaceId)!} progress={progress.get(c.id) ?? { total: 0, published: 0 }} showStage={false} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
