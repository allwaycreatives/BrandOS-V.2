'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { isDirty, setDirty } from '@/lib/dirtyFlag'

// The post opens as a panel over the calendar, like Notion's peek. Close with the X, Esc, or by clicking outside.
export default function PostModal({ children }: { children: React.ReactNode }) {
  const router = useRouter()

  function close() {
    if (isDirty() && !confirm('You have unsaved changes. Close without saving?')) return
    setDirty(false)
    router.back()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      setDirty(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div role="dialog" aria-modal="true" className="post-overlay" onClick={close} style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(6,5,4,0.55)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '4vh 12px', overflowY: 'auto' }}>
      <div className="post-pop" onClick={(e) => e.stopPropagation()} style={{ position: 'relative', width: '100%', maxWidth: 880, maxHeight: '92vh', overflowY: 'auto', background: 'var(--bg-card)', border: '1px solid var(--border-strong)', borderRadius: 22, boxShadow: '0 40px 100px rgba(0,0,0,0.5)' }}>
        <button type="button" onClick={close} aria-label="Close" className="post-close"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg></button>
        <div className="post-panel">{children}</div>
      </div>
    </div>
  )
}
