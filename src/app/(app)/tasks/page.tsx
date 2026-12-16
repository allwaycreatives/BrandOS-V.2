import BrandDot from '@/components/BrandDot'
import Link from 'next/link'
import { db } from '@/lib/db'
import { getOrCreateCurrentUser } from '@/lib/auth'
import { getUserBrands } from '@/lib/brands'
import TaskRow from '@/components/TaskRow'
import { dashSerif } from '@/components/dashboard/dashFont'

export default async function MyTasksPage({ searchParams }: { searchParams: { brand?: string } }) {
  const { user, organizationId } = await getOrCreateCurrentUser()
  // Clients only view and approve, so they have no task list here.
  const brands = (await getUserBrands(user.id, organizationId)).filter((b) => b.role !== 'client')
  const active = brands.find((b) => b.id === searchParams.brand)
  const shown = active ? [active] : brands

  const tasks = shown.length
    ? await db.task
        .findMany({
          where: { brandSpaceId: { in: shown.map((b) => b.id) }, status: { not: 'done' } },
          orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
        })
        .catch(() => [])
    : []

  const brandById = new Map(brands.map((b) => [b.id, b]))
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000)

  const groups = [
    { label: 'Overdue', items: tasks.filter((t) => t.dueDate && t.dueDate < startOfToday), overdue: true },
    { label: 'Today', items: tasks.filter((t) => t.dueDate && t.dueDate >= startOfToday && t.dueDate < endOfToday) },
    { label: 'Upcoming', items: tasks.filter((t) => t.dueDate && t.dueDate >= endOfToday) },
    { label: 'No due date', items: tasks.filter((t) => !t.dueDate) },
  ].filter((g) => g.items.length > 0)

  return (
    <div className={`dash ${dashSerif.variable}`}>
      <div className="dash-glow" aria-hidden="true" />
      <header style={{ margin: '12px 0 40px' }}>
        <h1 className="dash-title">My tasks</h1>
        <p className="dash-sub">Everything open, across all your brands.</p>
      </header>

      {brands.length > 1 && (
        <div className="chips" style={{ marginBottom: 48 }}>
          <Link href="/tasks" className={`chip chip-link${!active ? ' on' : ''}`}>
            All brands
          </Link>
          {brands.map((b) => (
            <Link key={b.id} href={`/tasks?brand=${b.id}`} className={`chip chip-link${active?.id === b.id ? ' on' : ''}`}>
              <BrandDot size={8} color={b.color} />
              {b.name}
            </Link>
          ))}
        </div>
      )}

      {groups.length === 0 && (
        <div className="card-empty">
          {brands.length === 0 ? 'Create a brand first, then add tasks to it.' : 'Nothing open. Add a task from Home, or open a brand to plan the next one.'}
        </div>
      )}

      {groups.map((g) => (
        <section key={g.label} className="dash-section">
          <div className="dash-h">
            <h2 style={g.overdue ? { color: 'var(--accent-text)' } : undefined}>{g.label}</h2>
            <span className="dash-count">{g.items.length} {g.items.length === 1 ? 'task' : 'tasks'}</span>
          </div>
          {g.items.map((t) => (
            <TaskRow key={t.id} id={t.id} title={t.title} status={t.status} dueDate={t.dueDate ? t.dueDate.toISOString() : null} brand={brandById.get(t.brandSpaceId)!} />
          ))}
        </section>
      ))}
    </div>
  )
}
