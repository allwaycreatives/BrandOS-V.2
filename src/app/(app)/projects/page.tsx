import { db } from '@/lib/db'
import { getOrCreateCurrentUser } from '@/lib/auth'
import { getUserBrands } from '@/lib/brands'
import { getProjectProgress } from '@/lib/projects'
import { createProject } from '../brand-spaces/[id]/projects/actions'
import { PROJECT_STAGES } from '../brand-spaces/[id]/projects/constants'
import ProjectCard from '@/components/ProjectCard'
import { dashSerif } from '@/components/dashboard/dashFont'

export default async function AllProjectsPage() {
  const { user, organizationId } = await getOrCreateCurrentUser()
  const brands = (await getUserBrands(user.id, organizationId)).filter((b) => b.role !== 'client')
  const brandById = new Map(brands.map((b) => [b.id, b]))

  const projects = brands.length
    ? await db.project.findMany({ where: { brandSpaceId: { in: brands.map((b) => b.id) } }, orderBy: { createdAt: 'desc' } }).catch(() => [])
    : []
  const progress = await getProjectProgress(projects.map((p) => p.id))

  return (
    <div className={`dash ${dashSerif.variable}`}>
      <div className="dash-glow" aria-hidden="true" />
      <header style={{ margin: '12px 0 40px' }}>
        <h1 className="dash-title">Projects</h1>
        <p className="dash-sub">Every piece of work across your brands and clients, from brief to delivered.</p>
      </header>

      {brands.length > 0 ? (
        <form action={createProject} className="new-row" style={{ marginBottom: 56 }}>
          <input name="name" required placeholder="New project, e.g. Brand film" style={{ flex: 1, minWidth: 220 }} />
          <select name="brandSpaceId" defaultValue={brands[0].id}>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <button className="primary" type="submit">Create project</button>
        </form>
      ) : (
        <div className="card-empty" style={{ marginBottom: 24 }}>Create a brand first, then add projects to it.</div>
      )}

      {brands.length > 0 && projects.length === 0 && (
        <div className="card-empty">No projects yet. Create your first one above, or start from a saved template.</div>
      )}

      {PROJECT_STAGES.map((stage) => {
        const list = projects.filter((p) => p.status === stage.key)
        if (list.length === 0) return null
        return (
          <section key={stage.key} className="dash-section">
            <div className="dash-h">
              <h2>{stage.label}</h2>
              <span className="dash-count">{list.length} {list.length === 1 ? 'project' : 'projects'}</span>
            </div>
            <div className="proj-grid">
              {list.map((p) => (
                <ProjectCard key={p.id} project={p} brand={brandById.get(p.brandSpaceId)!} progress={progress.get(p.id) ?? { total: 0, done: 0 }} showStage={false} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
