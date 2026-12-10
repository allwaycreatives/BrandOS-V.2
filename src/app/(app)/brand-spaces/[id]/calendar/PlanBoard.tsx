'use client'

import Link from 'next/link'
import { useState } from 'react'
import { scheduleCalendarItem } from './actions'
import QuickAdd from './QuickAdd'
import { addDays, gridDayLabel, mondayOf, monthKeyOf, todayKey, weekdayShort } from '@/lib/plan'

export type PlanItem = { id: string; title: string; platform: string; status: string; date: string | null; clientStatus: string; pillar: string | null; priority: string; time?: string | null }
export type PlatformTarget = { name: string; perWeek: number }

const DocIcon = ({ accent }: { accent?: boolean }) => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke={accent ? 'var(--accent-text)' : 'currentColor'} strokeWidth="1.4" style={{ flexShrink: 0, opacity: accent ? 1 : 0.6 }} aria-hidden="true">
    <path d="M4 1.7h5.2L12.3 5v9.3H4z" strokeLinejoin="round" />
    <path d="M9 1.8V5h3.2M6 8h4.3M6 10.6h4.3" strokeLinecap="round" />
  </svg>
)

// A month, one week per row. Click a day to add a post there, click a post to open it, drag a post to a new day.
// (Dragging needs a mouse or trackpad; on a phone, open the post and set its date there, or use "New post".)
export default function PlanBoard({
  brandSpaceId,
  initialItems,
  start,
  weeks,
  monthKey,
  dateField = 'publish',
  targets = [],
  canEdit = true,
  platforms,
  defaultPlatform,
  strategyHref,
  hasStrategy,
}: {
  brandSpaceId: string
  initialItems: PlanItem[]
  start: string
  weeks: number
  monthKey: string
  dateField?: 'publish' | 'production'
  targets?: PlatformTarget[]
  canEdit?: boolean
  platforms: string[]
  defaultPlatform: string
  strategyHref: string
  hasStrategy: boolean
}) {
  const [items, setItems] = useState(initialItems)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overKey, setOverKey] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [adding, setAdding] = useState<string | null>(null) // a day key, 'tray' (no date) or 'top' (the New post button)
  const today = todayKey()

  async function drop(day: string | null) {
    const id = dragId
    setDragId(null)
    setOverKey(null)
    if (!id || !canEdit) return
    const before = items.find((i) => i.id === id)
    if (!before || before.date === day) return
    setMsg(null)
    setItems((all) => all.map((i) => (i.id === id ? { ...i, date: day } : i)))
    const res = await scheduleCalendarItem(brandSpaceId, id, day, dateField)
    if (!res.ok) {
      setItems((all) => all.map((i) => (i.id === id ? { ...i, date: before.date } : i)))
      setMsg(res.error || 'Could not move this post.')
    }
  }

  const cellProps = (key: string) => ({
    onDragOver: (e: React.DragEvent) => {
      if (!dragId) return
      e.preventDefault()
      setOverKey(key)
    },
    onDragLeave: () => setOverKey((k) => (k === key ? null : k)),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      drop(key === 'tray' ? null : key)
    },
  })

  const chip = (i: PlanItem) => (
    <div
      key={i.id}
      className={`plan-chip${i.status === 'idea' ? ' is-idea' : ''}`}
      title={`${i.title}, ${i.platform}${i.status === 'idea' ? '. Idea, hidden from the client' : ''}`}
      draggable={canEdit}
      onDragStart={(e) => {
        setDragId(i.id)
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', i.id)
      }}
      onDragEnd={() => {
        setDragId(null)
        setOverKey(null)
      }}
    >
      <Link href={`/brand-spaces/${brandSpaceId}/calendar/${i.id}`} draggable={false}>
        <DocIcon accent={i.priority === 'high'} />
        <span className="t">{dateField === 'publish' && i.time ? `${i.time}  ` : ''}{i.title || 'Untitled'}</span>
      </Link>
      {i.clientStatus === 'approved' && i.status !== 'idea' && <span style={{ fontSize: 11, color: 'var(--accent-text)' }} aria-label="Approved">✓</span>}
      {i.clientStatus === 'changes_requested' && i.status !== 'idea' && <span style={{ fontSize: 11, color: 'var(--accent-text)' }} aria-label="Changes requested">↺</span>}
    </div>
  )

  const form = (date: string | null, showDate = false) => (
    <QuickAdd
      brandSpaceId={brandSpaceId}
      date={date}
      dateField={dateField}
      platforms={platforms}
      defaultPlatform={defaultPlatform}
      status="planned"
      showDate={showDate}
      onDone={() => setAdding(null)}
    />
  )

  const unscheduled = items.filter((i) => !i.date)
  const rows = Array.from({ length: weeks }, (_, w) => addDays(mondayOf(start), w * 7))

  // This week's goals, shown once above the calendar instead of above every week.
  const thisMonday = mondayOf(today)
  const showGoals = dateField === 'publish' && rows.includes(thisMonday)
  const weekEnd = addDays(thisMonday, 6)
  const goals = targets
    .filter((t) => t.perWeek >= 1)
    .map((t) => ({ ...t, planned: items.filter((i) => i.platform === t.name && i.status !== 'idea' && i.date && i.date >= thisMonday && i.date <= weekEnd).length }))

  return (
    <div>
      <div className="plan-toolbar">
        <div className="plan-goals">
          {showGoals && goals.length > 0 && (
            <>
              <span className="plan-goals-label">This week</span>
              {goals.map((g) => {
                const met = g.planned >= g.perWeek
                return (
                  <span key={g.name} className={`goal${met ? ' met' : ''}`} title={`${g.planned} of ${g.perWeek} planned for ${g.name} this week`}>
                    <span className="goal-name">{g.name}</span>
                    <span className="goal-n">{met ? 'Done' : `${g.planned}/${g.perWeek}`}</span>
                    <span className="goal-bar"><i style={{ width: `${Math.min(100, Math.round((g.planned / g.perWeek) * 100))}%` }} /></span>
                  </span>
                )
              })}
              {canEdit && <Link href={strategyHref} className="goal-edit">Change</Link>}
            </>
          )}
          {showGoals && goals.length === 0 && canEdit && !hasStrategy && (
            <span className="goal-hint">
              Want a nudge to stay consistent? <Link href={strategyHref}>Set a weekly rhythm</Link> and your progress shows here.
            </span>
          )}
        </div>
        {canEdit && (
          <button type="button" className="primary" onClick={() => setAdding(adding === 'top' ? null : 'top')}>
            New post
          </button>
        )}
      </div>

      {adding === 'top' && <div className="plan-topform">{form(dateField === 'publish' ? today : null, true)}</div>}

      <div {...cellProps('tray')} className={`plan-day${overKey === 'tray' ? ' is-over' : ''}`} style={{ marginBottom: 16, minHeight: 0 }}>
        <div className="plan-tray-head">
          <span>
            {dateField === 'production' ? 'No production date' : 'No date'} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>{unscheduled.length}</span>
          </span>
          {canEdit && adding !== 'tray' && (
            <button type="button" className="plan-plus always" aria-label="Add a post without a date" onClick={() => setAdding('tray')}>+</button>
          )}
        </div>
        {unscheduled.length === 0 && adding !== 'tray' ? (
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Every post has a date. Drag a post here to take its date off.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 190px), 1fr))', gap: 6 }}>{unscheduled.map(chip)}</div>
        )}
        {adding === 'tray' && <div style={{ marginTop: 8 }}>{form(null)}</div>}
      </div>

      {msg && <div style={{ fontSize: 13, color: 'var(--accent-text)', marginBottom: 10 }}>{msg}</div>}

      <div className="plan-weekdays" aria-hidden="true">
        {Array.from({ length: 7 }, (_, d) => (
          <div key={d}>{weekdayShort(addDays(mondayOf(start), d))}</div>
        ))}
      </div>

      {rows.map((monday) => (
        <div key={monday} style={{ marginBottom: 8 }}>
          <div className="plan-week">
            {Array.from({ length: 7 }, (_, d) => {
              const key = addDays(monday, d)
              const here = items.filter((i) => i.date === key)
              const outside = monthKeyOf(key) !== monthKey
              return (
                <div
                  key={key}
                  {...cellProps(key)}
                  onClick={(e) => {
                    if (!canEdit || (e.target as HTMLElement).closest('.plan-chip, .qa-form, .plan-plus')) return
                    setAdding(key)
                  }}
                  className={`plan-day${canEdit ? ' can-add' : ''}${overKey === key ? ' is-over' : ''}${key === today ? ' is-today' : ''}${here.length === 0 && adding !== key ? ' is-empty' : ''}${outside ? ' is-outside' : ''}`}
                >
                  <div className="plan-dhead">
                    <span className="plan-dwk">{weekdayShort(key)}</span>
                    <span className={`plan-dnum${key === today ? ' is-today' : ''}`}>{gridDayLabel(key)}</span>
                    {canEdit && adding !== key && (
                      <button type="button" className="plan-plus" aria-label={`Add a post on ${gridDayLabel(key)}`} onClick={() => setAdding(key)}>+</button>
                    )}
                  </div>
                  {here.map(chip)}
                  {adding === key && form(key)}
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
