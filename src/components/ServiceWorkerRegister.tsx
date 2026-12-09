'use client'

import { useEffect, useRef, useState } from 'react'

const WARM_KEY = 'brandos-warm-v3-at'
// The offline copy is refreshed at most twice a day, quietly, and not on data saver or very slow connections.
const WARM_EVERY_MS = 12 * 60 * 60 * 1000
const ROOTS = ['/dashboard', '/projects', '/tasks', '/campaigns', '/calendar', '/ideas', '/brand-spaces', '/templates']
const PUBLIC_PREFIXES = ['/sign-in', '/sign-up', '/discovery', '/share', '/review', '/brief', '/invite', '/gallery']

function post(msg: Record<string, unknown>) {
  navigator.serviceWorker?.ready.then((reg) => reg.active?.postMessage(msg)).catch(() => {})
}

// Registers the offline service worker, pre-loads your pages for offline use,
// sends changes made offline when you're back online, and shows a small status pill.
export default function ServiceWorkerRegister() {
  const [online, setOnline] = useState(true)
  const [pending, setPending] = useState(0)
  const [failed, setFailed] = useState(0)
  const [syncing, setSyncing] = useState(false)
  const [ready, setReady] = useState('')
  const [saving, setSaving] = useState('')
  const [warmFail, setWarmFail] = useState('')
  const quiet = useRef(false) // after the very first save, refreshing happens silently

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    setOnline(navigator.onLine)
    const isPublic = PUBLIC_PREFIXES.some((p) => location.pathname.startsWith(p)) || location.pathname === '/'

    navigator.serviceWorker.register('/sw.js').catch(() => {})

    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === 'warm-progress' && !quiet.current) setSaving(`Saving for offline use… ${e.data.pages} page${e.data.pages === 1 ? '' : 's'}`)
      if (e.data?.type === 'warmed') {
        setSaving('')
        if (e.data.pages > 0) {
          // only now is it safe to say the pages are saved
          try { localStorage.setItem(WARM_KEY, String(Date.now())) } catch {}
          setWarmFail('')
          if (!quiet.current) {
            setReady(`Ready for offline use (${e.data.pages} pages)`)
            setTimeout(() => setReady(''), 8000)
          }
        } else if (quiet.current) {
          // a quiet refresh that found nothing (for example signed out): try again in about an hour, not on every page
          try { localStorage.setItem(WARM_KEY, String(Date.now() - WARM_EVERY_MS + 60 * 60 * 1000)) } catch {}
        } else {
          setWarmFail(`Couldn't save for offline use${e.data.why?.length ? ` — ${e.data.why[0]}` : ''}`)
        }
      }
      if (e.data?.type === 'queue') {
        setPending(e.data.count || 0)
        setFailed(e.data.failed || 0)
        if (!e.data.count) setSyncing(false)
      }
    }
    navigator.serviceWorker.addEventListener('message', onMessage)

    let timer: ReturnType<typeof setTimeout> | undefined
    const sync = () => {
      // wait a moment so the sign-in session refreshes before we send anything
      clearTimeout(timer)
      timer = setTimeout(() => {
        setSyncing(true)
        post({ type: 'replay' })
        setTimeout(() => post({ type: 'status' }), 4000)
      }, 2500)
    }
    const goOnline = () => { setOnline(true); sync(); warm() }
    const goOffline = () => setOnline(false)

    const warm = () => {
      if (isPublic || !navigator.onLine) return
      let last = 0
      try { last = Number(localStorage.getItem(WARM_KEY) || 0) } catch {}
      if (Date.now() - last < WARM_EVERY_MS) return
      const conn = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection
      if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType || '')) return
      quiet.current = last > 0 // only the very first save is announced
      const links = Array.from(document.querySelectorAll('a[href^="/"]'))
        .map((a) => (a as HTMLAnchorElement).getAttribute('href') || '')
        .map((h) => h.split('#')[0].split('?')[0])
      const urls = Array.from(new Set([location.pathname, ...ROOTS, ...links]))
      if (!quiet.current) setSaving('Saving for offline use…')
      post({ type: 'warm', urls })
      // if nothing comes back, say so instead of staying silent (only the first time)
      setTimeout(() => setSaving((cur) => { if (cur && !quiet.current) setWarmFail('Offline saving did not finish'); return '' }), 120000)
    }

    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    post({ type: 'status' })
    if (navigator.onLine) {
      sync()
      // wait until the app has settled and the device is idle, so the first screen is never slowed down
      const t = setTimeout(() => {
        const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
        if (w.requestIdleCallback) w.requestIdleCallback(warm, { timeout: 20000 })
        else warm()
      }, 4000)
      return () => {
        clearTimeout(t); clearTimeout(timer)
        window.removeEventListener('online', goOnline)
        window.removeEventListener('offline', goOffline)
        navigator.serviceWorker.removeEventListener('message', onMessage)
      }
    }
    return () => {
      clearTimeout(timer)
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
      navigator.serviceWorker.removeEventListener('message', onMessage)
    }
  }, [])

  if (online && !pending && !failed && !ready && !saving && !warmFail) return null

  let text = ''
  if (!online) text = pending ? `Offline · ${pending} change${pending === 1 ? '' : 's'} saved, will sync` : 'Offline · changes will sync when you reconnect'
  else if (pending && syncing) text = `Syncing ${pending} change${pending === 1 ? '' : 's'}…`
  else if (pending) text = `${pending} change${pending === 1 ? '' : 's'} waiting to sync`
  else if (failed) text = 'Some changes could not sync'
  else if (ready) text = ready
  else if (saving) text = saving
  else if (warmFail) text = warmFail

  return (
    <div
      role="status"
      style={{
        position: 'fixed', left: '50%', transform: 'translateX(-50%)', zIndex: 9999,
        bottom: 'calc(env(safe-area-inset-bottom, 0px) + 14px)',
        background: online ? '#1f1f1f' : '#b45309', color: '#fff', border: '1px solid rgba(255,255,255,.18)',
        borderRadius: 999, padding: '8px 16px', fontSize: 13, fontWeight: 600,
        boxShadow: '0 6px 24px rgba(0,0,0,.45)', maxWidth: '92vw', textAlign: 'center',
      }}
    >
      {text}
      {online && warmFail && !pending && (
        <button onClick={() => { setWarmFail(''); try { localStorage.removeItem(WARM_KEY) } catch {}; setSaving('Saving for offline use…'); post({ type: 'warm', urls: ROOTS.concat([location.pathname]) }) }} style={{ marginLeft: 10, background: '#fff', color: '#000', border: 0, borderRadius: 999, padding: '3px 10px', fontWeight: 700, cursor: 'pointer' }}>
          Retry
        </button>
      )}
      {online && pending > 0 && !syncing && (
        <button onClick={() => { setSyncing(true); post({ type: 'replay' }) }} style={{ marginLeft: 10, background: '#fff', color: '#000', border: 0, borderRadius: 999, padding: '3px 10px', fontWeight: 700, cursor: 'pointer' }}>
          Sync now
        </button>
      )}
    </div>
  )
}
