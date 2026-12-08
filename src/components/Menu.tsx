'use client'
import { useEffect, useRef } from 'react'

// A small dropdown menu. Closes when you click elsewhere or press Escape.
export default function Menu({ label, iconOnly, align = 'left', children }: { label: string; iconOnly?: boolean; align?: 'left' | 'right'; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const away = (e: MouseEvent) => {
      const el = ref.current
      if (el && el.open && !el.contains(e.target as Node)) el.open = false
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && ref.current) ref.current.open = false
    }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [])
  return (
    <details ref={ref} className="menu">
      <summary className={`menu-btn${iconOnly ? ' icon' : ''}`} aria-label={iconOnly ? label : undefined}>
        {iconOnly ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="18.5" cy="12" r="1.6" /></svg>
        ) : (
          <>
            {label}
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
          </>
        )}
      </summary>
      <div className={`menu-panel${align === 'right' ? ' right' : ''}`}>{children}</div>
    </details>
  )
}
