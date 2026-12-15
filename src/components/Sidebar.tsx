'use client'
import BrandDot from '@/components/BrandDot'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import BrandLogo from '@/components/BrandLogo'
import NavIcon from '@/components/NavIcon'
import { useEffect, useState } from 'react'
import { Cormorant_Garamond } from 'next/font/google'

const signSerif = Cormorant_Garamond({ subsets: ['latin'], weight: ['500'], style: ['italic'], variable: '--font-serif-side' })

// The open brand's tools, grouped so eleven items read as three.
const GROUP_OF: Record<string, string> = {
  Overview: '', Discovery: 'Brand', Strategy: 'Brand', 'Brand Kit': 'Brand', Boards: 'Brand', Family: 'Brand',
  Projects: 'Work', Campaigns: 'Work', Ideas: 'Work', Calendar: 'Work', Tasks: 'Work',
  Reviews: 'Clients', Galleries: 'Clients', People: 'Clients',
}
const GROUPS = ['', 'Brand', 'Work', 'Clients']

type SidebarBrand = { id: string; name: string; color: string; role?: string; parentId?: string | null }

export default function Sidebar({ brands }: { brands: SidebarBrand[] }) {
  const pathname = usePathname()
  const [collapsedPref, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [open, setOpen] = useState(false)
  const [switching, setSwitching] = useState(false)
  // On phones the sidebar is a drawer and always shows full labels.
  const collapsed = collapsedPref && !mobile

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 820px)')
    const update = () => setMobile(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  // Close the drawer whenever you go somewhere.
  useEffect(() => {
    setOpen(false)
    setSwitching(false)
  }, [pathname])

  useEffect(() => {
    const stored = localStorage.getItem('sidebar-collapsed')
    if (stored === 'true') setCollapsed(true)
  }, [])

  function toggleCollapsed() {
    setCollapsed((prev) => {
      localStorage.setItem('sidebar-collapsed', String(!prev))
      return !prev
    })
  }

  const brandSpaceMatch = pathname.match(/\/brand-spaces\/([^/]+)/)
  const brandSpaceId = brandSpaceMatch?.[1]

  // Founder brands sit just under the shared brand they belong to.
  const roots = brands.filter((b) => !b.parentId || !brands.some((x) => x.id === b.parentId))
  const ordered = roots.flatMap((r) => [r, ...brands.filter((c) => c.parentId === r.id)])

  const mainItems = [
    { label: 'Home', href: '/dashboard', icon: 'home' },
    { label: 'My tasks', href: '/tasks', icon: 'tasks' },
    { label: 'All calendars', href: '/calendar', icon: 'calendar' },
    { label: 'Projects', href: '/projects', icon: 'projects' },
    { label: 'Campaigns', href: '/campaigns', icon: 'campaigns' },
    { label: 'Ideas', href: '/ideas', icon: 'ideas' },
    { label: 'Templates', href: '/templates', icon: 'templates' },
  ]

  const hasFamily = !!brandSpaceId && (brands.some((b) => b.parentId === brandSpaceId) || !!brands.find((b) => b.id === brandSpaceId)?.parentId)
  const allBrandItems = brandSpaceId
    ? [
        { label: 'Overview', href: `/brand-spaces/${brandSpaceId}`, icon: 'overview' },
        { label: 'Discovery', href: `/brand-spaces/${brandSpaceId}/discovery`, icon: 'discovery' },
        { label: 'Strategy', href: `/brand-spaces/${brandSpaceId}/strategy`, icon: 'strategy' },
        { label: 'Brand Kit', href: `/brand-spaces/${brandSpaceId}/brand-kit`, icon: 'brandkit' },
        { label: 'Projects', href: `/brand-spaces/${brandSpaceId}/projects`, icon: 'projects' },
        { label: 'Campaigns', href: `/brand-spaces/${brandSpaceId}/campaigns`, icon: 'campaigns' },
        { label: 'Ideas', href: `/brand-spaces/${brandSpaceId}/ideas`, icon: 'ideas' },
        { label: 'Reviews', href: `/brand-spaces/${brandSpaceId}/reviews`, icon: 'reviews' },
        { label: 'Galleries', href: `/brand-spaces/${brandSpaceId}/galleries`, icon: 'galleries' },
        { label: 'Calendar', href: `/brand-spaces/${brandSpaceId}/calendar`, icon: 'calendar' },
        { label: 'Boards', href: `/brand-spaces/${brandSpaceId}/boards`, icon: 'boards' },
        { label: 'Tasks', href: `/brand-spaces/${brandSpaceId}/tasks`, icon: 'tasks' },
        { label: 'People', href: `/brand-spaces/${brandSpaceId}/people`, icon: 'people' },
        ...(hasFamily ? [{ label: 'Family', href: `/brand-spaces/${brandSpaceId}/family`, icon: 'family' }] : []),
      ]
    : []

  const currentBrand = brands.find((b) => b.id === brandSpaceId)

  // Show only what this person can actually open.
  const currentRole = brands.find((b) => b.id === brandSpaceId)?.role
  const brandItems = allBrandItems.filter((item) => {
    if (currentRole === 'client') return !['Strategy', 'Projects', 'Campaigns', 'Ideas', 'Reviews', 'Galleries', 'People', 'Family'].includes(item.label)
    if (item.label === 'People') return currentRole === 'owner'
    return true
  })

  function renderLink(item: { label: string; href: string; icon: string }) {
    const isActive = pathname === item.href
    return (
      <Link
        key={item.href}
        href={item.href}
        title={collapsed ? item.label : undefined}
        className={`sidebar-link${isActive ? ' active' : ''}`}
        style={collapsed ? { justifyContent: 'center' } : undefined}
      >
        <NavIcon name={item.icon} />
        {!collapsed && <span>{item.label}</span>}
      </Link>
    )
  }

  return (
    <>
    <button type="button" className="mobile-menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}>☰</button>
    {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}
    <aside className={`sidebar ${signSerif.variable}${open ? ' open' : ''}`} style={{ width: collapsed ? 64 : 220 }}>
      <div className="sidebar-brand" style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}>
        {collapsed ? (
          <BrandLogo variant="icon" height={30} alt="Brand Console" />
        ) : (
          <BrandLogo variant="full" height={44} className="splash-fade splash-delay-1" />
        )}
      </div>

      <button type="button" className="sidebar-search" onClick={() => window.dispatchEvent(new Event('bc:palette'))} title="Jump to a brand or page (Ctrl+K)" aria-label="Jump to a brand or page" style={collapsed ? { justifyContent: 'center', padding: '10px 0' } : undefined}>
        <NavIcon name="search" size={17} />
        {!collapsed && (
          <>
            <span>Jump to</span>
            <kbd>Ctrl K</kbd>
          </>
        )}
      </button>

      <nav className="sidebar-nav">
        {currentBrand && brandItems.length > 0 ? (
          <>
            {/* Inside a brand the sidebar is about that brand only: a way back, a switcher, then its sections. */}
            <Link href="/dashboard" className="sidebar-link sidebar-back" title={collapsed ? 'Home' : undefined} style={collapsed ? { justifyContent: 'center' } : undefined}>
              <NavIcon name="back" />
              {!collapsed && <span>Home</span>}
            </Link>

            {collapsed ? (
              <div title={currentBrand.name} style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 14px' }}>
                <BrandDot size={11} color={currentBrand.color} />
              </div>
            ) : (
              <>
                <button type="button" className="sidebar-switch" onClick={() => setSwitching((v) => !v)} aria-expanded={switching}>
                  <BrandDot size={10} color={currentBrand.color} />
                  <span className="sidebar-switch-name">{currentBrand.name}</span>
                  <span className="sidebar-switch-chev" style={{ transform: switching ? 'rotate(180deg)' : undefined }}><NavIcon name="chevron" size={16} /></span>
                </button>
                {switching && (
                  <div className="sidebar-switch-list">
                    {ordered.map((b) => {
                      const isChild = !!b.parentId && roots.some((r) => r.id === b.parentId)
                      return (
                        <Link key={b.id} href={`/brand-spaces/${b.id}`} className="sidebar-link" style={{ marginLeft: isChild ? 12 : 0, color: b.id === currentBrand.id ? 'var(--text-primary)' : undefined }}>
                          <BrandDot size={9} color={b.color} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.name}</span>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </>
            )}

            <div className="sidebar-compact">
              {GROUPS.map((g) => {
                const items = brandItems.filter((i) => GROUP_OF[i.label] === g)
                if (items.length === 0) return null
                return (
                  <div key={g || 'top'}>
                    {g && !collapsed && <div className="sidebar-label" style={{ marginTop: 14, marginBottom: 2 }}>{g}</div>}
                    {g && collapsed && <div style={{ height: 10 }} />}
                    {items.map(renderLink)}
                  </div>
                )
              })}
            </div>
          </>
        ) : (
          <>
            {mainItems.map(renderLink)}

            {!collapsed && <div className="sidebar-label" style={{ marginTop: 24 }}>Brands</div>}
            {collapsed && <div style={{ height: 18 }} />}
            {ordered.map((b) => {
              const isChild = !!b.parentId && roots.some((r) => r.id === b.parentId)
              return (
                <div key={b.id} style={{ marginLeft: !collapsed && isChild ? 12 : 0 }}>
                  <Link
                    href={`/brand-spaces/${b.id}`}
                    title={collapsed ? b.name : undefined}
                    className="sidebar-link"
                    style={collapsed ? { justifyContent: 'center' } : undefined}
                  >
                    <BrandDot size={9} color={b.color} />
                    {!collapsed && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.name}</span>}
                  </Link>
                </div>
              )
            })}
            {brands.length === 0 && !collapsed && (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '4px 10px' }}>No brands yet</div>
            )}
          </>
        )}
      </nav>

      <button type="button" className="sidebar-collapse-btn" onClick={toggleCollapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
        {collapsed ? '»' : '« Collapse'}
      </button>

      <div className="sidebar-footer" style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}>
        {collapsed ? (
          <img src="/aw-mark.png" alt="All Way Creatives" style={{ width: 18, height: 18, objectFit: 'contain', opacity: 0.8 }} />
        ) : (
          <div className="sidebar-sign">
            <span className="sidebar-made">
              <img src="/aw-mark.png" alt="" style={{ width: 18, height: 18, objectFit: 'contain', opacity: 0.85 }} />
              <span style={{ whiteSpace: "nowrap" }}>by <em>All Way Creatives</em></span>
            </span>
            <span className="sidebar-legal">
              <a href="/privacy">Privacy</a>
              <a href="/terms">Terms</a>
            </span>
          </div>
        )}
      </div>
    </aside>
    </>
  )
}
