import { db } from '@/lib/db'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { assertBrandSpaceAccess } from '@/lib/auth'
import NewTaskForm from './NewTaskForm'
import TaskCard from './TaskCard'

export default async function TasksPage({ params }: { params: { id: string } }) {
  const access = await assertBrandSpaceAccess(params.id)
  if (!access) notFound()
  const { brandSpace } = access

  const tasks = await db.task
    .findMany({
      where: { brandSpaceId: params.id },
      orderBy: { createdAt: 'desc' },
      include: { assignee: { select: { name: true, email: true } } },
    })
    .catch(() => [])

  // Possible assignees: anyone in the owning organization, plus anyone
  // specifically invited to this brand space.
  const orgMembers = await db.membership
    .findMany({ where: { organizationId: brandSpace.organizationId }, include: { user: true } })
    .catch(() => [])
  const invited = await db.brandSpaceAccess
    .findMany({ where: { brandSpaceId: params.id }, include: { user: true } })
    .catch(() => [])

  const assigneeOptions = new Map<string, { id: string; label: string }>()
  for (const m of orgMembers) assigneeOptions.set(m.user.id, { id: m.user.id, label: m.user.name || m.user.email })
  for (const a of invited) assigneeOptions.set(a.user.id, { id: a.user.id, label: a.user.name || a.user.email })

  const allComments = await db.comment
    .findMany({
      where: { brandSpaceId: params.id, objectType: 'task' },
      orderBy: { createdAt: 'asc' },
      include: { author: { select: { name: true, email: true } } },
    })
    .catch(() => [])

  const commentsByTask = new Map<string, typeof allComments>()
  for (const c of allComments) {
    const list = commentsByTask.get(c.objectId) || []
    list.push(c)
    commentsByTask.set(c.objectId, list)
  }

  // To do first (soonest due date on top, then newest), done tasks tucked away below.
  const byDue = (a: { dueDate: Date | null; createdAt: Date }, b: { dueDate: Date | null; createdAt: Date }) => {
    if (a.dueDate && b.dueDate) return a.dueDate.getTime() - b.dueDate.getTime()
    if (a.dueDate) return -1
    if (b.dueDate) return 1
    return b.createdAt.getTime() - a.createdAt.getTime()
  }
  const todo = tasks.filter((x) => x.status !== 'done').sort(byDue)
  const done = tasks.filter((x) => x.status === 'done')
  const options = Array.from(assigneeOptions.values())
  const card = (task: (typeof tasks)[number]) => (
    <TaskCard
      key={task.id}
      brandSpaceId={params.id}
      task={{ ...task, dueDate: task.dueDate ? task.dueDate.toISOString() : null }}
      comments={commentsByTask.get(task.id) || []}
      assigneeOptions={options}
    />
  )

  return (
    <div style={{ maxWidth: 780 }}>
      <Link href={`/brand-spaces/${params.id}`} style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
        ← {brandSpace.name}
      </Link>

      <header style={{ margin: '16px 0 40px' }}>
        <h1 className="topbar-greeting">Tasks</h1>
        <p className="topbar-sub">Anything that needs doing for {brandSpace.name}. Attach a file to a task and you get creative tools for it.</p>
      </header>

      <NewTaskForm brandSpaceId={params.id} assigneeOptions={options} />

      {tasks.length === 0 && <div className="card-empty">No tasks yet. Add the first one above.</div>}

      {todo.length > 0 && (
        <section className="dash-section">
          <div className="dash-h"><h2>To do</h2><span className="dash-count">{todo.length} {todo.length === 1 ? 'task' : 'tasks'}</span></div>
          <div>{todo.map(card)}</div>
        </section>
      )}

      {done.length > 0 && (
        <details className="done-list">
          <summary>Done <span>{done.length}</span></summary>
          <div>{done.map(card)}</div>
        </details>
      )}
    </div>
  )
}
