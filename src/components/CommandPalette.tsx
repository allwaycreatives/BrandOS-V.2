'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import BrandDot from '@/components/BrandDot'
import NavIcon from '@/components/NavIcon'
import { WORKSPACE_PAGES, brandSections, type NavBrand } from '@/lib/navItems'

type Entry = { key: string; label: string; hint?: string; icon?: string; color?: string; href?: string; action?: 'task' | 'idea'; group: string }

const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

// Press Ctrl+K (or Cmd+K, or /) to jump anywhere: type a few letters, press Enter.
export default function CommandPalette({ brands }: { brands: NavBrand[] }) {
  const router = useRouter()
  const pathname = usePathname() || ''
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)

  const currentId = pathname.match(/^\/brand-spaces\/([^/]+)/)?.[1]
  const canCapture = brands.some((b) => b.role !== 'client')

  const all = useMemo<Entry[]>(() => {
    const out: Entry[] = []
    if (canCapture) {
      out.push({ key: 'a-task', label: 'Add a task', icon: 'plus', action: 'task', group: 'Quick add' })
      out.push({ key: 'a-idea', label: 'Add an idea', icon: 'plus', action: 'idea', group: 'Quick add' })
    }
    const current = brands.find((b) => b.id === currentId)
    if (current) {
      brandSections(current, brands).forEach((s) => out.push({ key: `cur-${s.href}`, label: s.label, hint: current.name, icon: s.icon, href: s.href, group: current.name }))
    }
    WORKSPACE_PAGES.forEach((p) => out.push({ key: p.href, label: p.label, icon: p.icon, href: p.href, group: 'Go to' }))
    brands.forEach((b) => out.push({ key: `b-${b.id}`, label: b.name, hint: 'Brand', color: b.color, href: `/brand-spaces/${b.id}`, group: 'Brands' }))
    // every section of every other brand, found by typing e.g. "promo cal"
    brands.forEach((b) => {
      if (b.id === currentId) return
      brandSections(b, brands).slice(1).forEach((s) => out.push({ key: `all-${s.href}`, label: `${b.name} ${s.label}`, hint: b.name, icon: s.icon, href: s.href, group: 'Everything' }))
    })
    return out
  }, [brands, currentId, canCapture])

  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    if (words.length === 0) return all.filter((e) => e.group !== 'Everything').slice(0, 30)
    const scored: { e: Entry; s: number }[] = []
    for (const e of all) {
      const hay = `${e.label} ${e.hint ?? ''} ${e.action ? 'new create' : ''}`.toLowerCase()
      if (!words.every((w) => hay.includes(w))) continue
      const lab = e.label.toLowerCase()
      let s = 0
      if (lab.startsWith(words[0])) s += 4
      if (lab === q.toLowerCase().trim()) s += 6
      if (e.group !== 'Everything') s += 2
      if (e.hint && e.hint === brands.find((b) => b.id === currentId)?.name) s += 1
      scored.push({ e, s })
    }
    return scored.sort((a, b) => b.s - a.s).slice(0, 9).map((x) => x.e)
  }, [q, all, brands, currentId])

  const show = useCallback(() => {
    setQ('')
    setActive(0)
    setOpen(true)
  }, [])
  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => {
          if (!o) { setQ(''); setActive(0) }
          return !o
        })
        return
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target) && !document.querySelector('[aria-modal="true"]')) {
        e.preventDefault()
        show()
      }
    }
    const onEvent = () => show()
    window.addEventListener('keydown', onKey)
    window.addEventListener('bc:palette', onEvent)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('bc:palette', onEvent)
    }
  }, [show])

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 10)
  }, [open])
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => setActive(0), [q])
  useEffect(() => {
    list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active, results])

  function choose(e: Entry | undefined) {
    if (!e) return
    setOpen(false)
    if (e.action) {
      setTimeout(() => window.dispatchEvent(new CustomEvent('bc:capture', { detail: { type: e.action } })), 30)
    } else if (e.href) {
      router.push(e.href)
    }
  }

  if (!open) return null

  let lastGroup = ''
  return (
    <div className="pal-overlay" role="dialog" aria-modal="true" aria-label="Jump to" onMouseDown={close}>
      <div className="pal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="pal-input">
          <NavIcon name="search" size={18} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to a brand, a page, or add something"
            aria-label="Jump to"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(results.length - 1, a + 1)) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
              else if (e.key === 'Enter') { e.preventDefault(); choose(results[active]) }
              else if (e.key === 'Escape') { e.preventDefault(); close() }
            }}
          />
        </div>
        <div className="pal-list" ref={list}>
          {results.length === 0 && <div className="pal-empty">Nothing matches &ldquo;{q}&rdquo;.</div>}
          {results.map((r, i) => {
            const head = q.trim() === '' && r.group !== lastGroup ? r.group : ''
            if (q.trim() === '') lastGroup = r.group
            return (
              <div key={r.key}>
                {head && <div className="pal-group">{head}</div>}
                <button type="button" className={`pal-item${i === active ? ' on' : ''}`} data-active={i === active} onMouseMove={() => setActive(i)} onClick={() => choose(r)}>
                  {r.color ? <BrandDot size={9} color={r.color} /> : <NavIcon name={r.icon || 'overview'} size={17} />}
                  <span className="pal-label">{r.label}</span>
                  {r.hint && q.trim() !== '' && r.group !== 'Everything' && <span className="pal-hint">{r.hint}</span>}
                </button>
              </div>
            )
          })}
        </div>
        <div className="pal-foot"><span>↑ ↓ to move</span><span>Enter to open</span><span>Esc to close</span></div>
      </div>
    </div>
  )
}
