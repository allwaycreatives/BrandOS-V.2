import BrandDot from '@/components/BrandDot'
import Link from 'next/link'
import { PROJECT_STAGES } from '@/app/(app)/brand-spaces/[id]/projects/constants'

export default function ProjectCard({
  project,
  brand,
  progress,
  showStage = true,
}: {
  project: { id: string; brandSpaceId: string; name: string; description: string | null; status: string; dueDate: Date | null }
  brand: { name: string; color: string }
  progress: { total: number; done: number }
  showStage?: boolean
}) {
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0
  const stage = PROJECT_STAGES.find((s) => s.key === project.status)?.label ?? project.status
  return (
    <Link href={`/brand-spaces/${project.brandSpaceId}/projects/${project.id}`} className="proj-card">
      <span className="proj-top">
        <BrandDot size={8} color={brand.color} />
        <span className="grow">{brand.name}</span>
        {showStage && <span>{stage}</span>}
      </span>
      <span className="proj-name">{project.name}</span>
      {project.description && <span className="proj-desc">{project.description}</span>}
      <span className="proj-bar"><i style={{ width: `${pct}%` }} /></span>
      <span className="proj-meta">
        <span>{progress.total === 0 ? 'No tasks yet' : `${progress.done} of ${progress.total} tasks done`}</span>
        {project.dueDate && <span>Due {project.dueDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>}
      </span>
    </Link>
  )
}
