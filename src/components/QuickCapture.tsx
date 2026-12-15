'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { quickCreateTask } from '@/app/actions'
import { createIdea } from '@/app/(app)/brand-spaces/[id]/ideas/actions'
import NavIcon from '@/components/NavIcon'

type Brand = { id: string; name: string; role?: string }
type Kind = 'task' | 'idea'
const LAST = 'bc-capture-brand'

const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

// A "+" on every page (or press C): capture a task or an idea in two seconds, then carry on.
// It stays open so you can add several in a row, and starts on the brand you are looking at.
export default function QuickCapture({ brands }: { brands: Brand[] }) {
  const pathname = usePathname() || ''
  const writable = brands.filter((b) => b.role !== 'client')
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<Kind>('task')
  const [title, setTitle] = useState('')
  const [brandId, setBrandId] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const defaultBrand = useCallback(() => {
    const here = pathname.match(/^\/brand-spaces\/([^/]+)/)?.[1]
    if (here && writable.some((b) => b.id === here)) return here
    try {
      const last = localStorage.getItem(LAST)
      if (last && writable.some((b) => b.id === last)) return last
    } catch {}
    return writable[0]?.id ?? ''
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, writable.map((b) => b.id).join(',')])

  const show = useCallback((k?: Kind) => {
    if (k) setKind(k)
    setBrandId(defaultBrand())
    setDone(null)
    setError(null)
    setOpen(true)
  }, [defaultBrand])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'c' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target) && !document.querySelector('[aria-modal="true"]')) {
        e.preventDefault()
        show()
      }
    }
    const onEvent = (e: Event) => show((e as CustomEvent).detail?.type)
    window.addEventListener('keydown', onKey)
    window.addEventListener('bc:capture', onEvent)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('bc:capture', onEvent)
    }
  }, [show])

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 30)
  }, [open, kind])
  useEffect(() => setOpen(false), [pathname])

  async function submit(e?: React.FormEvent) {
    e?.preventDefault()
    const t = title.trim()
    if (!t || !brandId || busy) return
    setBusy(true)
    setError(null)
    const fd = new FormData()
    fd.set('title', t)
    fd.set('brandSpaceId', brandId)
    try {
      await (kind === 'task' ? quickCreateTask(fd) : createIdea(fd))
      try { localStorage.setItem(LAST, brandId) } catch {}
      setDone(`${kind === 'task' ? 'Task' : 'Idea'} added`)
      setTitle('')
      setTimeout(() => setDone(null), 2200)
      input.current?.focus()
    } catch {
      setError('Could not add that. Please try again.')
    }
    setBusy(false)
  }

  if (writable.length === 0) return null

  return (
    <>
      {!open && (
        <button type="button" className="capture-fab" onClick={() => show()} aria-label="Quick add (press C)" title="Quick add (press C)">
          <NavIcon name="plus" size={24} />
        </button>
      )}
      {open && (
        <div className="capture" role="dialog" aria-label="Quick add" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false) } }}>
          <div className="capture-head">
            <div className="qc-tabs capture-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={kind === 'task'} className={`qc-tab${kind === 'task' ? ' on' : ''}`} onClick={() => setKind('task')}>Task</button>
              <button type="button" role="tab" aria-selected={kind === 'idea'} className={`qc-tab${kind === 'idea' ? ' on' : ''}`} onClick={() => setKind('idea')}>Idea</button>
            </div>
            <button type="button" className="capture-x" onClick={() => setOpen(false)} aria-label="Close quick add">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg>
            </button>
          </div>
          <form onSubmit={submit}>
            <input ref={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === 'task' ? 'What needs doing?' : 'What is the idea?'} aria-label="Title" maxLength={200} />
            <div className="capture-row">
              <select value={brandId} onChange={(e) => setBrandId(e.target.value)} aria-label="Brand">
                {writable.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              <button className="primary" type="submit" disabled={busy || !title.trim()}>{busy ? 'Adding...' : 'Add'}</button>
            </div>
          </form>
          <div className={`capture-note${error ? ' bad' : ''}`} role="status" aria-live="polite">
            {error ?? done ?? 'Press Enter to add. It stays open for the next one.'}
          </div>
        </div>
      )}
    </>
  )
}
