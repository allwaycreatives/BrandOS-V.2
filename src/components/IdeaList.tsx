import BrandDot from '@/components/BrandDot'
import Menu from '@/components/Menu'
import { createIdea, promoteIdea, archiveIdea, deleteIdea, sendIdeaToCompany, makePostFromIdea } from '@/app/(app)/brand-spaces/[id]/ideas/actions'

type Brand = { id: string; name: string; color: string; parentId?: string | null }
type Idea = { id: string; brandSpaceId: string; title: string; notes: string | null }

// Shared by the all-brands Ideas page and each brand's own Ideas page.
export default function IdeaList({ ideas, brands, fixedBrandId }: { ideas: Idea[]; brands: Brand[]; fixedBrandId?: string }) {
  const brandById = new Map(brands.map((b) => [b.id, b]))
  return (
    <div>
      {brands.length > 0 ? (
        <form action={createIdea} className="new-row" style={{ marginBottom: 56 }}>
          <input name="title" required placeholder="Park an idea, e.g. Behind-the-scenes series" style={{ flex: 1, minWidth: 220 }} />
          {fixedBrandId ? (
            <input type="hidden" name="brandSpaceId" value={fixedBrandId} />
          ) : (
            <select name="brandSpaceId" defaultValue={brands[0].id}>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          )}
          <button className="primary" type="submit">Save idea</button>
          <input name="notes" placeholder="A line of detail (optional)" style={{ flexBasis: '100%' }} />
        </form>
      ) : (
        <div className="card-empty" style={{ marginBottom: 24 }}>Create a brand first, then park ideas for it.</div>
      )}

      {ideas.length === 0 && brands.length > 0 && <div className="card-empty">No open ideas. Anything you think of goes here, no pressure to act on it yet.</div>}

      <div>
        {ideas.map((idea) => {
          const brand = brandById.get(idea.brandSpaceId)
          const company = brand?.parentId ? brandById.get(brand.parentId) : undefined
          return (
            <div key={idea.id} className="idea-row">
              <div className="idea-main">
                {brand && !fixedBrandId && (
                  <div className="idea-brand">
                    <BrandDot size={8} color={brand.color} />
                    <span>{brand.name}</span>
                  </div>
                )}
                <div className="idea-title">{idea.title}</div>
                {idea.notes && <div className="idea-notes">{idea.notes}</div>}
              </div>
              <div className="idea-actions">
                <Menu label="Turn into">
                  <form action={makePostFromIdea.bind(null, idea.id)} className="menu-post">
                    <select name="platform" aria-label="Platform">
                      {['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'X', 'Facebook'].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                    <button type="submit">Make a post</button>
                  </form>
                  <form action={promoteIdea.bind(null, idea.id, 'campaign')}>
                    <button type="submit">Campaign</button>
                  </form>
                  <form action={promoteIdea.bind(null, idea.id, 'project')}>
                    <button type="submit">Project</button>
                  </form>
                  {company && (
                    <form action={sendIdeaToCompany.bind(null, idea.id)}>
                      <button type="submit">Send to {company.name}</button>
                    </form>
                  )}
                </Menu>
                <Menu label="More" iconOnly align="right">
                  <form action={archiveIdea.bind(null, idea.id)}>
                    <button type="submit">Archive</button>
                  </form>
                  <form action={deleteIdea.bind(null, idea.id)}>
                    <button type="submit" className="danger">Delete</button>
                  </form>
                </Menu>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
