import Link from 'next/link'
import BrandDot from '@/components/BrandDot'

type Brand = { id: string; name: string; color: string; role: string; parentId?: string | null }

// Every brand as a calm tile: its name, and one or two short lines under it.
export default function BrandTiles({ brands, openByBrand, title }: { brands: Brand[]; openByBrand: Map<string, number>; title: string }) {
  const byId = new Map(brands.map((b) => [b.id, b]))
  return (
    <section className="dash-section">
      <div className="dash-h"><h2>{title}</h2></div>
      <div className="dash-tiles">
        {brands.map((b) => {
          const open = openByBrand.get(b.id) ?? 0
          const parent = b.parentId ? byId.get(b.parentId) : undefined
          const relation = parent ? `Part of ${parent.name}` : b.role === 'client' ? 'Client' : b.role === 'team_member' ? 'Team member' : ''
          return (
            <Link key={b.id} href={`/brand-spaces/${b.id}`} className="dash-tile">
              <span className="dash-tile-name">
                <span style={{ marginTop: 7, display: 'inline-flex' }}><BrandDot size={9} color={b.color} /></span>
                <span>{b.name}</span>
              </span>
              <span className="dash-tile-meta">
                {relation && <span>{relation}</span>}
                {b.role !== 'client' && <span>{open === 0 ? 'No open tasks' : `${open} open ${open === 1 ? 'task' : 'tasks'}`}</span>}
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
