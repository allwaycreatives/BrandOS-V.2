'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import BrandDot from '@/components/BrandDot'
import { updateTaskStatus } from '@/app/(app)/brand-spaces/[id]/tasks/actions'
import { formatDue, isOverdue, type DateLike } from '@/lib/format'

const STATUS_LABEL: Record<string, string> = { open: 'To do', in_progress: 'In progress', done: 'Done' }

// One task in a list (Home, My tasks). Tick the circle to finish it without opening anything.
export default function TaskRow({
  id,
  title,
  status,
  dueDate,
  brand,
}: {
  id: string
  title: string
  status: string
  dueDate: DateLike
  brand: { id: string; name: string; color: string }
}) {
  const [done, setDone] = useState(status === 'done')
  const [, start] = useTransition()
  const overdue = isOverdue(dueDate, done ? 'done' : status)

  function toggle() {
    const next = !done
    setDone(next)
    start(() => {
      updateTaskStatus(brand.id, id, next ? 'done' : 'open').catch(() => setDone(!next))
    })
  }

  return (
    <div className={`task-row${done ? ' is-done' : ''}`}>
      <button type="button" className={`task-check${done ? ' on' : ''}`} onClick={toggle} aria-label={done ? 'Mark as not done' : 'Mark as done'} aria-pressed={done}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
      </button>
      <Link href={`/brand-spaces/${brand.id}/tasks`} className="task-link">
        <span className="task-main">
          <span className="task-title">{title}</span>
          <span className="task-meta">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><BrandDot size={8} color={brand.color} />{brand.name}</span>
            {!done && status === 'in_progress' && <span>{STATUS_LABEL.in_progress}</span>}
          </span>
        </span>
        {dueDate && <span className={`task-due${overdue ? ' overdue' : ''}`}>{formatDue(dueDate)}</span>}
      </Link>
    </div>
  )
}
