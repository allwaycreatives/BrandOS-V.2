'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Menu from '@/components/Menu'
import BrandDot from '@/components/BrandDot'
import { createFromTemplate, deleteTemplate } from './actions'

// One saved template: use it for a brand in one tap. Delete sits in the quiet menu and asks twice.
export default function UseTemplate({ templateId, name, summary, brands }: { templateId: string; name: string; summary: string; brands: { id: string; name: string; color?: string | null }[] }) {
  const router = useRouter()
  const [sure, setSure] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function use(brandId: string) {
    setError(null)
    startTransition(async () => {
      const res = await createFromTemplate(templateId, brandId)
      if (res.href) router.push(res.href)
      else setError(res.error || 'Something went wrong. Please try again.')
    })
  }
  function remove() {
    if (!sure) return setSure(true)
    startTransition(async () => {
      await deleteTemplate(templateId)
      router.refresh()
    })
  }

  return (
    <div className="proj-card tpl-card" onMouseLeave={() => setSure(false)}>
      <div className="tpl-top">
        <h3>{name}</h3>
        <Menu label={`More for ${name}`} iconOnly align="right">
          <button type="button" className="danger" onClick={remove} disabled={isPending}>
            {sure ? 'Tap again to delete' : 'Delete template'}
          </button>
        </Menu>
      </div>
      <p className="tpl-sum">{summary}</p>
      <div className="tpl-foot">
        {brands.length === 0 ? (
          <span className="muted">Create a brand first.</span>
        ) : isPending ? (
          <span className="muted" role="status">Working…</span>
        ) : brands.length === 1 ? (
          <button type="button" className="tpl-use" onClick={() => use(brands[0].id)}>Use for {brands[0].name}</button>
        ) : (
          <Menu label="Use for">
            {brands.map((b) => (
              <button key={b.id} type="button" className="tpl-brand" onClick={() => use(b.id)}>
                <BrandDot color={b.color} /> {b.name}
              </button>
            ))}
          </Menu>
        )}
      </div>
      {error && <p className="tpl-error" role="alert">{error}</p>}
    </div>
  )
}
