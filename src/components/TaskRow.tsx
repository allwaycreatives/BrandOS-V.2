import BrandDot from '@/components/BrandDot'
import Link from 'next/link'

const STATUS_LABEL: Record<string, string> = { open: 'To do', in_progress: 'In progress', done: 'Done' }

export function formatDue(d: Date | null): string {
  return d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''
}

export default function TaskRow({
  title,
  status,
  dueDate,
  brand,
  overdue,
}: {
  title: string
  status: string
  dueDate: Date | null
  brand: { id: string; name: string; color: string }
  overdue?: boolean
}) {
  return (
    <Link href={`/brand-spaces/${brand.id}/tasks`} className="task-row">
      <span style={{ marginTop: 7, display: 'inline-flex' }}>
        <BrandDot size={9} color={brand.color} />
      </span>
      <span className="task-main">
        <span className="task-title">{title}</span>
        <span className="task-meta">
          <span>{brand.name}</span>
          <span>{STATUS_LABEL[status] ?? status}</span>
        </span>
      </span>
      {dueDate && <span className={`task-due${overdue ? ' overdue' : ''}`}>{formatDue(dueDate)}</span>}
    </Link>
  )
}
