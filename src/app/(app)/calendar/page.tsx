import BrandDot from '@/components/BrandDot'
import Link from 'next/link'
import { getOrCreateCurrentUser } from '@/lib/auth'
import { getUserBrands } from '@/lib/brands'
import { getAgenda } from '@/lib/agenda'
import { addDays, gridDayLabel, lastDayOf, mondayOf, monthKeyOf, monthTitle, todayKey, weekdayShort } from '@/lib/plan'

const CameraIcon = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" style={{ flexShrink: 0, opacity: 0.8 }} aria-hidden="true">
    <rect x="1.8" y="4.2" width="9" height="7.6" rx="1.4" />
    <path d="M10.8 7l3.4-1.8v5.6L10.8 9z" strokeLinejoin="round" />
  </svg>
)

// Every brand's calendar in one place: what goes out when, and when you are filming. Colour shows the brand.
export default async function AllCalendarsPage({ searchParams }: { searchParams: { m?: string; brand?: string } }) {
  const { user, organizationId } = await getOrCreateCurrentUser()
  const brands = (await getUserBrands(user.id, organizationId)).filter((b) => b.role !== 'client')

  if (brands.length === 0) {
    return (
      <div style={{ maxWidth: 560 }}>
        <div className="topbar-greeting">All calendars</div>
        <div className="card-empty" style={{ marginTop: 16 }}>Create a brand first, then its posts and shoots will show up here.</div>
      </div>
    )
  }

  const filterId = brands.find((b) => b.id === searchParams.brand)?.id
  const shown = filterId ? brands.filter((b) => b.id === filterId) : brands
  const byId = new Map(brands.map((b) => [b.id, b]))

  const monthKey = /^\d{4}-\d{2}$/.test(searchParams.m || '') ? (searchParams.m as string) : monthKeyOf(todayKey())
  const firstDay = `${monthKey}-01`
  const lastDay = lastDayOf(monthKey)
  const start = mondayOf(firstDay)
  const weeks = Math.ceil((Math.round((Date.parse(lastDay) - Date.parse(start)) / 86400000) + 1) / 7)
  const gridEnd = addDays(start, weeks * 7)
  const today = todayKey()

  const { posts, shoots } = await getAgenda(shown.map((b) => b.id), start, gridEnd)

  const href = (m: string | null, brand: string | undefined = filterId) => {
    const q = [m ? `m=${m}` : '', brand ? `brand=${brand}` : ''].filter(Boolean).join('&')
    return q ? `/calendar?${q}` : '/calendar'
  }
  const tint = (color: string | null | undefined) => ({ '--brand': color || 'var(--text-muted)' }) as React.CSSProperties
  const nothing = !posts.some((p) => monthKeyOf(p.date) === monthKey) && !shoots.some((s) => monthKeyOf(s.date) === monthKey)

  return (
    <div className="ac">
      <h1 className="topbar-greeting">All calendars</h1>

      {brands.length > 1 && (
        <nav className="ac-brands" aria-label="Show one brand">
          <Link href={`/calendar?m=${monthKey}`} className={`ac-brand${filterId ? '' : ' on'}`} aria-current={filterId ? undefined : 'page'}>Everyone</Link>
          {brands.map((b) => (
            <Link key={b.id} href={href(monthKey, b.id)} className={`ac-brand${filterId === b.id ? ' on' : ''}`} aria-current={filterId === b.id ? 'page' : undefined} style={tint(b.color)}>
              <BrandDot size={9} color={b.color} /> {b.name}
            </Link>
          ))}
        </nav>
      )}

      <div className="dash-h ac-head">
        <h2>{monthTitle(monthKey)}</h2>
        <div className="ac-nav">
          <Link href={href(monthKeyOf(addDays(firstDay, -1)))} className="chip chip-link" aria-label="Previous month">←</Link>
          <Link href={href(null)} className="chip chip-link">Today</Link>
          <Link href={href(monthKeyOf(addDays(lastDay, 1)))} className="chip chip-link" aria-label="Next month">→</Link>
        </div>
      </div>

      {nothing && <p className="ac-note">Nothing planned this month.</p>}

      <div className="plan-weekdays" aria-hidden="true">
        {Array.from({ length: 7 }, (_, d) => (
          <div key={d}>{weekdayShort(addDays(start, d))}</div>
        ))}
      </div>

      {Array.from({ length: weeks }, (_, w) => {
        const monday = addDays(start, w * 7)
        return (
          <div key={monday} className="plan-week" style={{ marginBottom: 8 }}>
            {Array.from({ length: 7 }, (_, d) => {
              const key = addDays(monday, d)
              const dayShoots = shoots.filter((s) => s.date === key)
              const dayPosts = posts.filter((p) => p.date === key)
              const empty = dayShoots.length + dayPosts.length === 0
              const outside = monthKeyOf(key) !== monthKey
              return (
                <div key={key} className={`plan-day${key === today ? ' is-today' : ''}${empty ? ' is-empty' : ''}${outside ? ' is-outside' : ''}`}>
                  <div className="plan-dhead">
                    <span className={`plan-dnum${key === today ? ' is-today' : ''}`}>{gridDayLabel(key)}</span>
                    <span className="plan-dwk">{weekdayShort(key)}</span>
                  </div>
                  {dayShoots.map((s) => {
                    const b = byId.get(s.brandId)
                    if (!b) return null
                    const what = `Shoot, ${s.count} ${s.count === 1 ? 'post' : 'posts'}`
                    return (
                      <Link key={`s-${s.brandId}`} href={`/brand-spaces/${b.id}/shoot/${key}`} className="ac-item is-shoot" style={tint(b.color)} title={`${b.name}: ${what}`}>
                        <CameraIcon />
                        <span className="t">{what}</span>
                        <span className="who">{b.name}</span>
                      </Link>
                    )
                  })}
                  {dayPosts.map((p) => {
                    const b = byId.get(p.brandId)
                    if (!b) return null
                    return (
                      <Link key={p.id} href={`/brand-spaces/${b.id}/calendar/${p.id}`} className={`ac-item${p.status === 'idea' ? ' is-idea' : ''}`} style={tint(b.color)} title={`${b.name}: ${p.title || 'Untitled'} (${p.platform}${p.status === 'idea' ? ', idea' : ''})`}>
                        <span className="t">{p.title || 'Untitled'}</span>
                        {p.time && <span className="time">{p.time}</span>}
                        <span className="who">{b.name}</span>
                      </Link>
                    )
                  })}
                </div>
              )
            })}
          </div>
        )
      })}

      {filterId && (
        <p className="ac-note">
          <Link href={`/brand-spaces/${filterId}/calendar?m=${monthKey}`}>Open {byId.get(filterId)?.name}’s calendar</Link> to add or move posts.
        </p>
      )}
    </div>
  )
}
