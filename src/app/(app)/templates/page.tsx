import Link from 'next/link'
import { db } from '@/lib/db'
import { getOrCreateCurrentUser } from '@/lib/auth'
import { getUserBrands } from '@/lib/brands'
import UseTemplate from './UseTemplate'
import type { TemplatePayload } from './actions'

const GROUPS = [
  { kind: 'project', title: 'Projects' },
  { kind: 'campaign', title: 'Campaigns' },
  { kind: 'board', title: 'Boards' },
]

function describe(kind: string, p: TemplatePayload) {
  const n = (x: number, one: string, many: string) => `${x} ${x === 1 ? one : many}`
  if (kind === 'board') return n(p.cards?.length ?? 0, 'card', 'cards')
  if (kind === 'campaign') return `${n(p.content?.length ?? 0, 'content idea', 'content ideas')}, ${n(p.tasks?.length ?? 0, 'task', 'tasks')}`
  return `${n(p.tasks?.length ?? 0, 'task', 'tasks')}, ${n(p.boards?.length ?? 0, 'board', 'boards')}`
}

export default async function TemplatesPage() {
  const { user, organizationId } = await getOrCreateCurrentUser()
  const brands = (await getUserBrands(user.id, organizationId)).filter((b) => b.role !== 'client').map((b) => ({ id: b.id, name: b.name, color: b.color }))
  const templates = await db.template.findMany({ where: { organizationId }, orderBy: { createdAt: 'desc' } }).catch(() => [])

  return (
    <div style={{ maxWidth: 1100 }}>
      <h1 className="topbar-greeting">Templates</h1>
      <p className="topbar-sub" style={{ marginBottom: 40 }}>Set it up once, use it for any brand.</p>

      {templates.length === 0 && (
        <div className="tpl-empty">
          <h2>Nothing saved yet</h2>
          <p>Open a project, campaign or board that works well and choose “Save as template”. It will wait here for your next client.</p>
          <Link href="/dashboard" className="chip chip-link">Go to your brands</Link>
        </div>
      )}

      {GROUPS.map((g) => {
        const list = templates.filter((t) => t.kind === g.kind)
        if (list.length === 0) return null
        return (
          <section key={g.kind} className="dash-section">
            <div className="dash-h">
              <h2>{g.title}</h2>
            </div>
            <div className="proj-grid">
              {list.map((t) => (
                <UseTemplate key={t.id} templateId={t.id} name={t.name} summary={describe(t.kind, t.payloadJson as unknown as TemplatePayload)} brands={brands} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
