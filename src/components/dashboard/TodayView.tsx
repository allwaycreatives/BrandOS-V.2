import Link from 'next/link'
import BrandDot from '@/components/BrandDot'

type Brand = { id: string; name: string; color: string }
type Shoot = { date: string; brandId: string; count: number }
type Post = { id: string; date: string; brandId: string; title: string; status: string; platform: string; time?: string | null }

// "Coming up": shoots and posts going out today and tomorrow, with no boxes and no all-caps labels.
export default function TodayView({ brands, shoots, posts, today, tomorrow }: { brands: Brand[]; shoots: Shoot[]; posts: Post[]; today: string; tomorrow: string }) {
  const byId = new Map(brands.map((b) => [b.id, b]))

  const day = (key: string, label: string) => {
    const s = shoots.filter((x) => x.date === key && byId.has(x.brandId))
    const p = posts.filter((x) => x.date === key && byId.has(x.brandId) && x.status !== 'idea')
    return (
      <div className="dash-day">
        <div className="dash-day-label">{label}</div>
        {s.length + p.length === 0 ? (
          <div className="dash-empty">Nothing scheduled.</div>
        ) : (
          <div>
            {s.map((x) => {
              const b = byId.get(x.brandId) as Brand
              return (
                <Link key={`s-${x.brandId}`} href={`/brand-spaces/${b.id}/shoot/${key}`} className="dash-item">
                  <span style={{ marginTop: 7, display: 'inline-flex' }}><BrandDot size={9} color={b.color} /></span>
                  <span style={{ minWidth: 0 }}>
                    <span className="dash-item-title">Shoot day</span>
                    <span className="dash-item-meta"><span>{b.name}</span><span>{x.count} {x.count === 1 ? 'post' : 'posts'}</span></span>
                  </span>
                </Link>
              )
            })}
            {p.map((x) => {
              const b = byId.get(x.brandId) as Brand
              return (
                <Link key={x.id} href={`/brand-spaces/${b.id}/calendar/${x.id}`} className="dash-item">
                  <span style={{ marginTop: 7, display: 'inline-flex' }}><BrandDot size={9} color={b.color} /></span>
                  <span style={{ minWidth: 0 }}>
                    <span className="dash-item-title">{x.title}</span>
                    <span className="dash-item-meta">{x.time && <span>{x.time}</span>}<span>{b.name}</span><span>{x.platform}</span></span>
                  </span>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  return (
    <section className="dash-section">
      <div className="dash-h"><h2>Coming up</h2><Link href="/calendar">All calendars</Link></div>
      <div className="dash-today">
        {day(today, 'Today')}
        {day(tomorrow, 'Tomorrow')}
      </div>
    </section>
  )
}
