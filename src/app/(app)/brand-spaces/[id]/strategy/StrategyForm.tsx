'use client'

import { useEffect, useRef, useState } from 'react'
import { saveStrategy } from './actions'
import { PLATFORMS } from '../campaigns/constants'
import type { Strategy, Pillar, PlatformRole, Series } from '@/lib/strategy'

const ROLES: { key: PlatformRole['role']; label: string }[] = [
  { key: 'primary', label: 'Main platform' },
  { key: 'secondary', label: 'Second platform' },
  { key: 'supporting', label: 'Extra' },
]

const RHYTHMS: { v: number; label: string }[] = [
  { v: 7, label: 'Every day' },
  { v: 5, label: '5 times a week' },
  { v: 3, label: '3 times a week' },
  { v: 2, label: 'Twice a week' },
  { v: 1, label: 'Once a week' },
  { v: 0.5, label: 'Twice a month' },
  { v: 0.25, label: 'Once a month' },
  { v: 0, label: 'No fixed rhythm' },
]

// Starting points, so nobody faces a blank page. Tap one to add it, then make it yours.
const TOPIC_IDEAS: [string, string][] = [
  ['Behind the scenes', 'The process, the people and the mess behind the work.'],
  ['Tips and how-to', 'Useful things your audience can use today.'],
  ['Client results', 'Proof: before and afters, wins and kind words.'],
  ['Our story', 'Who you are and why you do this.'],
  ['Offers and updates', 'What you sell, new launches and news.'],
]
const SERIES_IDEAS: [string, string][] = [
  ['Monday tips', 'One quick tip people can use this week.'],
  ['Behind the scenes Friday', 'A look at how the week went.'],
  ['Client spotlight', 'One client, one result.'],
]

type Status = 'idle' | 'saving' | 'saved' | 'error'

export default function StrategyForm({ brandSpaceId, initial }: { brandSpaceId: string; initial: Strategy }) {
  const [s, setS] = useState<Strategy>(initial)
  const [status, setStatus] = useState<Status>('idle')
  const first = useRef(true)

  const upd = <K extends keyof Strategy>(key: K, v: Strategy[K]) => setS((x) => ({ ...x, [key]: v }))
  const setRow = <T,>(key: 'pillars' | 'platforms' | 'series', i: number, patch: Partial<T>) =>
    setS((x) => ({ ...x, [key]: (x[key] as unknown as T[]).map((r, idx) => (idx === i ? { ...r, ...patch } : r)) }))
  const removeRow = (key: 'pillars' | 'platforms' | 'series', i: number) => setS((x) => ({ ...x, [key]: (x[key] as unknown[]).filter((_, idx) => idx !== i) } as Strategy))

  // Everything saves by itself a moment after you stop typing.
  async function save(data: Strategy) {
    setStatus('saving')
    try {
      const res = await saveStrategy(brandSpaceId, data)
      setStatus(res.ok ? 'saved' : 'error')
    } catch {
      setStatus('error')
    }
  }
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setStatus('saving')
    const t = setTimeout(() => save(s), 900)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s])
  useEffect(() => {
    if (status !== 'saved') return
    const t = setTimeout(() => setStatus('idle'), 2400)
    return () => clearTimeout(t)
  }, [status])

  const addPillar = (name = '', line = '') => upd('pillars', [...s.pillars, { name, line, core: s.pillars.length === 0 }])
  const addPlatform = (name?: string) => {
    const pick = name || PLATFORMS.find((n) => !s.platforms.some((p) => p.name === n)) || PLATFORMS[0]
    const isFirst = s.platforms.length === 0
    upd('platforms', [...s.platforms, { name: pick, role: isFirst ? 'primary' : 'supporting', perWeek: isFirst ? 3 : 1, expression: '' }])
  }
  const addSeries = (name = '', line = '') => upd('series', [...s.series, { name, pillar: '', line }])

  const xBtn = (onClick: () => void, what: string) => (
    <button type="button" onClick={onClick} aria-label={`Remove ${what}`} className="plan-x">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg>
    </button>
  )
  const step = (n: number, title: string, why: string, done: boolean, children: React.ReactNode) => (
    <section className="plan-step">
      <div className="plan-head">
        <span className={`plan-num${done ? ' done' : ''}`}>{done ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg> : n}</span>
        <div>
          <h2 className="plan-title">{title}</h2>
          <p className="plan-why">{why}</p>
        </div>
      </div>
      <div className="plan-body">{children}</div>
    </section>
  )

  const topicsLeft = TOPIC_IDEAS.filter(([n]) => !s.pillars.some((p) => p.name.trim().toLowerCase() === n.toLowerCase()))
  const platformsLeft = PLATFORMS.filter((n) => !s.platforms.some((p) => p.name === n))
  const seriesLeft = SERIES_IDEAS.filter(([n]) => !s.series.some((p) => p.name.trim().toLowerCase() === n.toLowerCase()))

  return (
    <div>
      {step(1, 'What will you post about?', 'Pick 3 to 5 topics. Every post you plan gets one as a tag, so you can see at a glance if you are covering what matters.', s.pillars.some((p) => p.name.trim()), (
        <>
          {s.pillars.map((p, i) => (
            <div key={i} className="plan-row">
              <div className="plan-main">
                <input value={p.name} onChange={(e) => setRow<Pillar>('pillars', i, { name: e.target.value })} placeholder="Topic, e.g. Behind the scenes" aria-label="Topic" />
                <input className="plan-sub" value={p.line} onChange={(e) => setRow<Pillar>('pillars', i, { line: e.target.value })} placeholder="What it covers (optional)" aria-label="What this topic covers" />
              </div>
              <button type="button" className={`plan-flag${p.core ? ' on' : ''}`} onClick={() => setRow<Pillar>('pillars', i, { core: !p.core })} title="Your most important topic">
                {p.core ? 'Main focus' : 'Make main focus'}
              </button>
              {xBtn(() => removeRow('pillars', i), 'topic')}
            </div>
          ))}
          {topicsLeft.length > 0 && s.pillars.length < 12 && (
            <div className="plan-ideas">
              <span className="plan-ideas-label">{s.pillars.length === 0 ? 'Not sure? Tap one to start:' : 'More ideas:'}</span>
              <div className="chips">
                {topicsLeft.map(([n, l]) => (
                  <button key={n} type="button" className="chip chip-link" onClick={() => addPillar(n, l)}>+ {n}</button>
                ))}
              </div>
            </div>
          )}
          {s.pillars.length < 12 && <button type="button" className="plan-add" onClick={() => addPillar()}>+ Add your own topic</button>}
        </>
      ))}

      {step(2, 'Where, and how often?', 'Choose your platforms and a weekly rhythm. Your calendar will show how you are doing against it, like "Instagram: 2 of 3 this week".', s.platforms.length > 0, (
        <>
          {s.platforms.map((p, i) => (
            <div key={i} className="plan-row">
              <div className="plan-main">
                <div className="plan-inline">
                  <select value={p.name} onChange={(e) => setRow<PlatformRole>('platforms', i, { name: e.target.value })} aria-label="Platform">
                    {Array.from(new Set([...PLATFORMS, p.name].filter(Boolean))).map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                  <select value={String(p.perWeek)} onChange={(e) => setRow<PlatformRole>('platforms', i, { perWeek: Number(e.target.value) })} aria-label="How often">
                    {RHYTHMS.some((r) => r.v === p.perWeek) ? null : <option value={String(p.perWeek)}>{p.perWeek} a week</option>}
                    {RHYTHMS.map((r) => (
                      <option key={r.v} value={String(r.v)}>{r.label}</option>
                    ))}
                  </select>
                  <select value={p.role} onChange={(e) => setRow<PlatformRole>('platforms', i, { role: e.target.value as PlatformRole['role'] })} aria-label="How important">
                    {ROLES.map((r) => (
                      <option key={r.key} value={r.key}>{r.label}</option>
                    ))}
                  </select>
                </div>
                <input className="plan-sub" value={p.expression} onChange={(e) => setRow<PlatformRole>('platforms', i, { expression: e.target.value })} placeholder="What this platform is for (optional), e.g. Come watch the journey" aria-label="What this platform is for" />
              </div>
              {xBtn(() => removeRow('platforms', i), 'platform')}
            </div>
          ))}
          {platformsLeft.length > 0 && s.platforms.length < 12 && (
            <div className="plan-ideas">
              <span className="plan-ideas-label">{s.platforms.length === 0 ? 'Where do you show up? Tap to add:' : 'Add another:'}</span>
              <div className="chips">
                {platformsLeft.map((n) => (
                  <button key={n} type="button" className="chip chip-link" onClick={() => addPlatform(n)}>+ {n}</button>
                ))}
              </div>
            </div>
          )}
        </>
      ))}

      {step(3, 'Any regular shows?', 'Optional. A recurring format, like "Monday tips", gives people a reason to come back, and makes planning faster because you already know what the post is.', s.series.some((x) => x.name.trim()), (
        <>
          {s.series.map((p, i) => (
            <div key={i} className="plan-row">
              <div className="plan-main">
                <div className="plan-inline">
                  <input value={p.name} onChange={(e) => setRow<Series>('series', i, { name: e.target.value })} placeholder="Name, e.g. Monday tips" aria-label="Series name" style={{ flex: '1 1 200px' }} />
                  <select value={p.pillar} onChange={(e) => setRow<Series>('series', i, { pillar: e.target.value })} aria-label="Which topic it belongs to">
                    <option value="">Any topic</option>
                    {s.pillars.filter((x) => x.name.trim()).map((x) => (
                      <option key={x.name} value={x.name}>{x.name}</option>
                    ))}
                  </select>
                </div>
                <input className="plan-sub" value={p.line} onChange={(e) => setRow<Series>('series', i, { line: e.target.value })} placeholder="What a post in this series is" aria-label="What a post in this series is" />
              </div>
              {xBtn(() => removeRow('series', i), 'series')}
            </div>
          ))}
          {seriesLeft.length > 0 && s.series.length < 40 && (
            <div className="plan-ideas">
              <span className="plan-ideas-label">{s.series.length === 0 ? 'Ideas to start with:' : 'More ideas:'}</span>
              <div className="chips">
                {seriesLeft.map(([n, l]) => (
                  <button key={n} type="button" className="chip chip-link" onClick={() => addSeries(n, l)}>+ {n}</button>
                ))}
              </div>
            </div>
          )}
          {s.series.length < 40 && <button type="button" className="plan-add" onClick={() => addSeries()}>+ Add your own</button>}
        </>
      ))}

      <details className="plan-more" open={!!(s.mission || s.seasonName || s.seasonStory)}>
        <summary>Optional: your bigger story</summary>
        <p className="plan-why" style={{ margin: '10px 0 18px' }}>A place to keep your &quot;why&quot; and what you are focused on right now.</p>
        <label className="plan-label">Why does this brand make content?</label>
        <textarea rows={2} value={s.mission} onChange={(e) => upd('mission', e.target.value)} placeholder="One or two sentences" />
        <label className="plan-label">What is this season about?</label>
        <input value={s.seasonName} onChange={(e) => upd('seasonName', e.target.value)} placeholder="A name for it, e.g. Starting from where I am" />
        <textarea rows={3} value={s.seasonStory} onChange={(e) => upd('seasonStory', e.target.value)} placeholder="The story of this season (optional)" style={{ marginTop: 10 }} />
      </details>

      <div className={`plan-status${status !== 'idle' ? ' show' : ''}${status === 'error' ? ' bad' : ''}`} role="status" aria-live="polite">
        {status === 'saving' && 'Saving...'}
        {status === 'saved' && 'Saved'}
        {status === 'error' && (
          <>
            Could not save.{' '}
            <button type="button" className="link-btn" onClick={() => save(s)}>Try again</button>
          </>
        )}
      </div>
    </div>
  )
}
