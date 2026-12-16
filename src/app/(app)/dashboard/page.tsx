import BrandDot from '@/components/BrandDot'
import Link from 'next/link'
import { db } from '@/lib/db'
import { getOrCreateCurrentUser } from '@/lib/auth'
import { getUserBrands } from '@/lib/brands'
import { getCampaignProgress } from '@/lib/campaigns'
import CampaignCard from '@/components/CampaignCard'
import ProjectCard from '@/components/ProjectCard'
import { getProjectProgress } from '@/lib/projects'
import TaskRow from '@/components/TaskRow'
import FirstRun from '@/components/FirstRun'
import QuickCreate from '@/components/QuickCreate'
import DashHeader from '@/components/dashboard/DashHeader'
import { dashSerif } from '@/components/dashboard/dashFont'
import { currentUser } from '@clerk/nextjs/server'
import BrandTiles from '@/components/dashboard/BrandTiles'
import TodayPanel from '@/components/TodayPanel'
import { TEMPLATE_LIST } from '../brand-spaces/[id]/boards/templates'

export default async function HomePage() {
  const { user, organizationId } = await getOrCreateCurrentUser()
  const brands = await getUserBrands(user.id, organizationId)
  const workBrands = brands.filter((b) => b.role !== 'client')
  const isClientOnly = brands.length > 0 && workBrands.length === 0
  const weekAhead = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

  // Everything below only needs the list of brands, so we ask for it all at the same time instead of one after another.
  const [clerkUser, dueSoon, openCounts, activeCampaigns, activeProjects, reviewItems, waitingOnYou, openTasks] = await Promise.all([
    // The name comes straight from the person's account, so it is always the one they signed up with (and updates if they change it).
    currentUser().catch(() => null),
    workBrands.length
      ? db.task
          .findMany({
            where: { brandSpaceId: { in: workBrands.map((b) => b.id) }, status: { not: 'done' }, dueDate: { not: null, lte: weekAhead } },
            orderBy: { dueDate: 'asc' },
            take: 6,
          })
          .catch(() => [])
      : [],
    workBrands.length
      ? db.task
          .groupBy({ by: ['brandSpaceId'], where: { brandSpaceId: { in: workBrands.map((b) => b.id) }, status: { not: 'done' } }, _count: { _all: true } })
          .catch(() => [])
      : [],
    workBrands.length
      ? db.campaign
          .findMany({ where: { brandSpaceId: { in: workBrands.map((b) => b.id) }, status: { not: 'done' } }, orderBy: { createdAt: 'desc' }, take: 4 })
          .catch(() => [])
      : [],
    workBrands.length
      ? db.project
          .findMany({ where: { brandSpaceId: { in: workBrands.map((b) => b.id) }, status: { not: 'delivered' } }, orderBy: { createdAt: 'desc' }, take: 4 })
          .catch(() => [])
      : [],
    workBrands.length
      ? db.deliverable
          .findMany({
            where: { brandSpaceId: { in: workBrands.map((b) => b.id) }, status: { in: ['in_review', 'changes_requested'] } },
            orderBy: { updatedAt: 'desc' },
            take: 6,
          })
          .catch(() => [])
      : [],
    // For clients: the work waiting on them, one tap from the review page.
    isClientOnly
      ? db.deliverable
          .findMany({
            where: { brandSpaceId: { in: brands.map((b) => b.id) }, status: 'in_review', reviewToken: { not: null } },
            orderBy: { updatedAt: 'desc' },
            take: 10,
            select: { id: true, title: true, version: true, reviewToken: true, brandSpaceId: true },
          })
          .catch(() => [])
      : [],
    // What to do next: open tasks, then we put the soonest due date first (tasks with no date come after).
    workBrands.length
      ? db.task
          .findMany({ where: { brandSpaceId: { in: workBrands.map((b) => b.id) }, status: { not: 'done' } }, orderBy: { createdAt: 'desc' }, take: 40 })
          .catch(() => [])
      : [],
  ])
  const nextUp = [...openTasks]
    .sort((a, b) => {
      if (a.dueDate && b.dueDate) return a.dueDate.getTime() - b.dueDate.getTime()
      if (a.dueDate) return -1
      if (b.dueDate) return 1
      return b.createdAt.getTime() - a.createdAt.getTime()
    })
    .slice(0, 6)
  const [campaignProgress, projectProgress] = await Promise.all([
    getCampaignProgress(activeCampaigns.map((c) => c.id)),
    getProjectProgress(activeProjects.map((p) => p.id)),
  ])
  const rawFirst = clerkUser?.firstName?.trim() || user.name?.split(' ')[0]
  const firstName = rawFirst ? rawFirst.charAt(0).toUpperCase() + rawFirst.slice(1) : undefined

  const openByBrand = new Map(openCounts.map((c) => [c.brandSpaceId, c._count._all]))
  const brandById = new Map(brands.map((b) => [b.id, b]))
  const totalOpen = openCounts.reduce((n, c) => n + c._count._all, 0)

  const sub = isClientOnly
    ? waitingOnYou.length > 0
    ? `${waitingOnYou.length} ${waitingOnYou.length === 1 ? 'item is' : 'items are'} waiting for your feedback.`
    : "What we're working on together."
    : brands.length === 0
    ? "Let's set up your first brand."
    : dueSoon.length > 0
    ? `${dueSoon.length} ${dueSoon.length === 1 ? 'task needs' : 'tasks need'} you this week.`
    : totalOpen > 0
    ? `${totalOpen} open ${totalOpen === 1 ? 'task' : 'tasks'}, none due this week.`
    : 'You are all caught up.'

  return (
    <div className={`dash ${dashSerif.variable}`}>
      <DashHeader name={firstName} sub={sub} />

      {!isClientOnly && brands.length === 0 && <FirstRun templates={TEMPLATE_LIST} />}

      {!isClientOnly && brands.length > 0 && <QuickCreate brands={workBrands.map((b) => ({ id: b.id, name: b.name }))} />}

      {!isClientOnly && workBrands.length > 0 && <TodayPanel brands={workBrands.map((b) => ({ id: b.id, name: b.name, color: b.color }))} />}

      {!isClientOnly && nextUp.length > 0 && (
        <div style={{ marginBottom: 52 }}>
          <div className="dash-h"><h2>Next up</h2><Link href="/tasks">See all tasks</Link></div>
          {nextUp.map((t) => (
            <TaskRow
              key={t.id}
              id={t.id}
              title={t.title}
              status={t.status}
              dueDate={t.dueDate ? t.dueDate.toISOString() : null}
              brand={brandById.get(t.brandSpaceId)!}
            />
          ))}
        </div>
      )}

      {!isClientOnly && reviewItems.length > 0 && (
        <div style={{ marginBottom: 52 }}>
          <div className="dash-h"><h2>Reviews</h2></div>
          {reviewItems.map((r) => {
            const b = brandById.get(r.brandSpaceId)
            const changes = r.status === 'changes_requested'
            return (
              <Link key={r.id} href={`/brand-spaces/${r.brandSpaceId}/reviews/${r.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: 13.5 }}>
                {b && <BrandDot size={9} color={b.color} />}
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</span>
                <span style={{ fontSize: 11.5, color: changes ? 'var(--accent-text)' : 'var(--text-muted)' }}>{changes ? 'Changes requested' : 'Waiting on client'}</span>
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)', minWidth: 70, textAlign: 'right' }}>{b?.name}</span>
              </Link>
            )
          })}
        </div>
      )}

      {!isClientOnly && activeProjects.length > 0 && (
        <div style={{ marginBottom: 52 }}>
          <div className="dash-h"><h2>Projects</h2><Link href="/projects">See all</Link></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 12 }}>
            {activeProjects.map((p) => (
              <ProjectCard key={p.id} project={p} brand={brandById.get(p.brandSpaceId)!} progress={projectProgress.get(p.id) ?? { total: 0, done: 0 }} />
            ))}
          </div>
        </div>
      )}

      {!isClientOnly && activeCampaigns.length > 0 && (
        <div style={{ marginBottom: 52 }}>
          <div className="dash-h"><h2>Campaigns</h2><Link href="/campaigns">See all</Link></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 12 }}>
            {activeCampaigns.map((c) => (
              <CampaignCard key={c.id} campaign={c} brand={brandById.get(c.brandSpaceId)!} progress={campaignProgress.get(c.id) ?? { total: 0, published: 0 }} />
            ))}
          </div>
        </div>
      )}

      {isClientOnly && waitingOnYou.length > 0 && (
        <div style={{ marginBottom: 52 }}>
          <div className="dash-h"><h2>Waiting for your feedback</h2></div>
          {waitingOnYou.map((d) => (
            <Link key={d.id} href={`/review/${d.reviewToken}`} className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <BrandDot size={9} color={brandById.get(d.brandSpaceId)?.color} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontWeight: 600 }}>{d.title}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{brandById.get(d.brandSpaceId)?.name} · version {d.version}</span>
              </span>
              <span style={{ fontSize: 13, color: 'var(--accent-text)', fontWeight: 600 }}>Review →</span>
            </Link>
          ))}
        </div>
      )}

      {brands.length > 0 && <BrandTiles brands={brands} openByBrand={openByBrand} title={isClientOnly ? 'Your brand' : 'Your brands'} />}
    </div>
  )
}
