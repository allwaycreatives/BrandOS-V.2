'use client'

import { useEffect, useRef, useState } from 'react'
import { createCalendarItem } from './actions'

const LAST = 'bc-last-platform'

// The fastest way to put something on the calendar: a title, a platform, Enter. Remembers the platform you used last.
export default function QuickAdd({
  brandSpaceId,
  date,
  dateField,
  platforms,
  defaultPlatform,
  status,
  showDate,
  onDone,
}: {
  brandSpaceId: string
  date: string | null
  dateField: 'publish' | 'production'
  platforms: string[]
  defaultPlatform: string
  status: 'planned' | 'idea'
  showDate?: boolean
  onDone: () => void
}) {
  const [title, setTitle] = useState('')
  const [platform, setPlatform] = useState(defaultPlatform)
  const [day, setDay] = useState(date ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    input.current?.focus()
    try {
      const last = localStorage.getItem(LAST)
      if (last && platforms.includes(last)) setPlatform(last)
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function submit(e?: React.FormEvent) {
    e?.preventDefault()
    if (!title.trim() || busy) return
    setBusy(true)
    setError(null)
    const fd = new FormData()
    fd.set('title', title.trim())
    fd.set('platform', platform)
    fd.set('date', day)
    fd.set('dateField', dateField)
    fd.set('status', status)
    try {
      await createCalendarItem(brandSpaceId, fd)
      try { localStorage.setItem(LAST, platform) } catch {}
      setTitle('')
      onDone()
    } catch {
      setError('Could not add this. Please try again.')
    }
    setBusy(false)
  }

  return (
    <form
      onSubmit={submit}
      className={`qa-form${showDate ? ' wide' : ''}`}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          onDone()
        }
      }}
    >
      <input ref={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What are you posting?" aria-label="Title" maxLength={200} />
      <div className="qa-form-row">
        <select value={platform} onChange={(e) => setPlatform(e.target.value)} aria-label="Platform">
          {platforms.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        {showDate && <input type="date" value={day} onChange={(e) => setDay(e.target.value)} aria-label="Date (optional)" />}
        <button className="primary" type="submit" disabled={busy || !title.trim()}>{busy ? 'Adding...' : 'Add'}</button>
        <button type="button" className="link-btn" onClick={onDone}>Cancel</button>
      </div>
      {error && <div className="qa-form-err">{error}</div>}
    </form>
  )
}
