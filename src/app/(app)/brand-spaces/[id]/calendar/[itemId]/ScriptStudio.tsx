'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

type Mode = 'write' | 'read'
type Prefs = { size: number; speed: number; mirror: boolean }
const PREFS_KEY = 'bc-teleprompter'
const SIZE_MIN = 24
const SIZE_MAX = 110
const SPEED_MIN = 1
const SPEED_MAX = 12

export const countWords = (t: string) => (t.trim().match(/\S+/g) || []).length
// People speak at roughly 150 words a minute, so 2.5 words a second.
export function spokenTime(words: number) {
  const s = Math.round(words / 2.5)
  if (s < 60) return `${s} sec`
  const m = Math.floor(s / 60)
  const r = s % 60
  return r ? `${m} min ${r} sec` : `${m} min`
}

const Icon = ({ d, size = 18 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)

// A full-screen place for the script. Write: a calm page with nothing else on it.
// Read: a teleprompter for filming. Big text, scrolls by itself, and keeps the phone screen awake.
export default function ScriptStudio({ title, label, value, onChange, startMode = 'write', onClose }: { title: string; label: string; value: string; onChange: (v: string) => void; startMode?: Mode; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>(startMode)
  const [playing, setPlaying] = useState(false)
  const [prefs, setPrefs] = useState<Prefs>({ size: 52, speed: 4, mirror: false })
  const [idle, setIdle] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const pos = useRef(0)
  const prefsRef = useRef(prefs)
  prefsRef.current = prefs
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // remembered settings (big text on a phone, a bit smaller on a laptop)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY)
      if (raw) setPrefs((p) => ({ ...p, ...JSON.parse(raw) }))
      else if (window.innerWidth < 640) setPrefs((p) => ({ ...p, size: 38 }))
    } catch {}
  }, [])
  const update = (patch: Partial<Prefs>) =>
    setPrefs((p) => {
      const next = { ...p, ...patch }
      try { localStorage.setItem(PREFS_KEY, JSON.stringify(next)) } catch {}
      return next
    })

  const bump = useCallback(() => {
    setIdle(false)
    if (idleTimer.current) clearTimeout(idleTimer.current)
    idleTimer.current = setTimeout(() => setIdle(true), 2800)
  }, [])
  useEffect(() => {
    bump()
    return () => { if (idleTimer.current) clearTimeout(idleTimer.current) }
  }, [bump, playing, mode])

  // the scrolling engine
  useEffect(() => {
    if (!playing || mode !== 'read') return
    const el = scroller.current
    if (!el) return
    pos.current = el.scrollTop
    let last = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000)
      last = t
      pos.current += (10 + prefsRef.current.speed * 14) * dt
      el.scrollTop = pos.current
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        setPlaying(false)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, mode])

  // keep the screen awake while reading
  useEffect(() => {
    if (mode !== 'read') return
    let lock: { release: () => Promise<void> } | null = null
    const nav = navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    nav.wakeLock?.request('screen').then((l) => { lock = l }).catch(() => {})
    return () => { lock?.release().catch(() => {}) }
  }, [mode])

  // keyboard: Esc closes only the studio (not the post behind it)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        e.preventDefault()
        onClose()
        return
      }
      if (mode !== 'read') return
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'TEXTAREA' || tag === 'INPUT') return
      if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p) }
      else if (e.key === 'ArrowUp') { e.preventDefault(); update({ speed: Math.min(SPEED_MAX, prefsRef.current.speed + 1) }) }
      else if (e.key === 'ArrowDown') { e.preventDefault(); update({ speed: Math.max(SPEED_MIN, prefsRef.current.speed - 1) }) }
      else if (e.key === '+' || e.key === '=') update({ size: Math.min(SIZE_MAX, prefsRef.current.size + 4) })
      else if (e.key === '-') update({ size: Math.max(SIZE_MIN, prefsRef.current.size - 4) })
      else if (e.key.toLowerCase() === 'm') update({ mirror: !prefsRef.current.mirror })
      else if (e.key.toLowerCase() === 'r') restart()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, onClose])

  function restart() {
    pos.current = 0
    if (scroller.current) scroller.current.scrollTop = 0
    setPlaying(false)
  }

  const words = countWords(value)
  if (typeof document === 'undefined') return null

  return createPortal(
    <div className="studio" role="dialog" aria-modal="true" aria-label="Script" onMouseMove={bump} onTouchStart={bump}>
      <div className="studio-bar">
        <button type="button" className="studio-back" onClick={onClose}>
          <Icon d="M14.5 6 8.5 12l6 6" size={16} /> Back to post
        </button>
        <div className="studio-title">{title || 'Untitled'} <span>{label}</span></div>
        <div className="studio-seg" role="group" aria-label="Mode">
          <button type="button" className={mode === 'write' ? 'on' : ''} aria-pressed={mode === 'write'} onClick={() => { setMode('write'); setPlaying(false) }}>Write</button>
          <button type="button" className={mode === 'read' ? 'on' : ''} aria-pressed={mode === 'read'} onClick={() => setMode('read')}>Read</button>
        </div>
      </div>

      {mode === 'write' ? (
        <div className="studio-write">
          <textarea autoFocus value={value} onChange={(e) => onChange(e.target.value)} placeholder="Write your script here. Nothing else on the screen." aria-label="Script" />
          <div className="studio-meta">{words} {words === 1 ? 'word' : 'words'}{words > 0 ? `, about ${spokenTime(words)} spoken` : ''}</div>
        </div>
      ) : (
        <div className="tp">
          {value.trim() ? (
            <>
              <div ref={scroller} className="tp-scroll" onWheel={() => setPlaying(false)} onTouchStart={() => setPlaying(false)} onClick={() => setPlaying((p) => !p)}>
                <div className="tp-text" style={{ fontSize: prefs.size, transform: prefs.mirror ? 'scaleX(-1)' : undefined }}>{value}</div>
              </div>
              <div className="tp-mark" aria-hidden="true" />
            </>
          ) : (
            <div className="tp-empty">Nothing to read yet. Switch to <b>Write</b> and add your script.</div>
          )}
          <div className={`tp-ctl${idle && playing ? ' hide' : ''}`} onMouseMove={bump}>
            <button type="button" onClick={restart} aria-label="Back to the start" title="Back to the start (R)"><Icon d="M4 12a8 8 0 1 0 3-6.2M4 4v4.5h4.5" /></button>
            <span className="sep" />
            <button type="button" onClick={() => update({ speed: Math.max(SPEED_MIN, prefs.speed - 1) })} aria-label="Slower" title="Slower (Down arrow)"><Icon d="M6 12h12" /></button>
            <span className="val" title="Speed">{prefs.speed}</span>
            <button type="button" onClick={() => update({ speed: Math.min(SPEED_MAX, prefs.speed + 1) })} aria-label="Faster" title="Faster (Up arrow)"><Icon d="M12 6v12M6 12h12" /></button>
            <button type="button" className="go" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause' : 'Play'} title="Play or pause (Space)">
              {playing ? <Icon d="M9 6v12M15 6v12" /> : <Icon d="m8 5.5 11 6.5-11 6.5z" />}
            </button>
            <span className="sep" />
            <button type="button" onClick={() => update({ size: Math.max(SIZE_MIN, prefs.size - 4) })} aria-label="Smaller text" title="Smaller text (-)">A<small>−</small></button>
            <button type="button" onClick={() => update({ size: Math.min(SIZE_MAX, prefs.size + 4) })} aria-label="Bigger text" title="Bigger text (+)">A<small>+</small></button>
            <span className="sep" />
            <button type="button" className={prefs.mirror ? 'on' : ''} onClick={() => update({ mirror: !prefs.mirror })} aria-pressed={prefs.mirror} title="Mirror the text for a prompter glass (M)">Mirror</button>
          </div>
        </div>
      )}
    </div>,
    document.body
  )
}
