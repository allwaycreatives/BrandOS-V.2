'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import UploadBar from '@/components/UploadBar'
import { useFileUpload } from '@/lib/useFileUpload'
import { updateCalendarItemDetails, deleteCalendarItem, type ItemDetails } from '../actions'
import { PLATFORMS } from '../../campaigns/constants'
import { CONTENT_TYPES, PRIORITIES, typeOf } from '@/lib/contentOptions'
import { setDirty } from '@/lib/dirtyFlag'
import type { Strategy } from '@/lib/strategy'

const STAGES = [
  { key: 'idea', label: 'Idea' },
  { key: 'planned', label: 'Planned' },
  { key: 'in_production', label: 'In production' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'published', label: 'Published' },
]

type TextKey = 'hook' | 'cta' | 'objective' | 'keyMessage' | 'caption' | 'successMetric' | 'notes' | 'script' | 'productionNotes' | 'assetUrl'

// One post. The essentials are on top (stage, platform, when, hook, caption); everything else is under "More details".
// It saves by itself a moment after you stop typing.
export default function CalendarItemForm({ brandSpaceId, itemId, initial, strategy, clientLine }: { brandSpaceId: string; itemId: string; initial: ItemDetails; strategy: Strategy; clientLine: string }) {
  const router = useRouter()
  const [v, setV] = useState(initial)
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(initial))
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const thumbUpload = useFileUpload()
  const uploading = thumbUpload.uploading
  const fileRef = useRef<HTMLInputElement>(null)
  const first = useRef(true)
  const set = <K extends keyof ItemDetails>(key: K, val: ItemDetails[K]) => setV((x) => ({ ...x, [key]: val }))

  const dirty = JSON.stringify(v) !== savedSnapshot
  useEffect(() => {
    setDirty(dirty)
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => () => setDirty(false), [])

  // Save a moment after the last change.
  async function save(data: ItemDetails) {
    const snap = JSON.stringify(data)
    const res = await updateCalendarItemDetails(brandSpaceId, itemId, data)
    if (!res.ok) {
      setError(res.error || 'Could not save.')
      return
    }
    setError(null)
    setSavedSnapshot(snap)
    router.refresh()
  }
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (uploading) return
    const t = setTimeout(() => {
      save(v).catch(() => setError('Could not save. Check your connection.'))
    }, 800)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, uploading])

  const type = typeOf(v.contentType)
  const isText = v.contentType === 'text' || v.contentType === 'article'
  const isVideo = !!type?.video
  const pillarNames = Array.from(new Set([...strategy.pillars.map((p) => p.name), v.pillar].filter(Boolean)))
  const seriesNames = Array.from(new Set([...strategy.series.filter((s) => !v.pillar || !s.pillar || s.pillar === v.pillar).map((s) => s.name), v.series].filter(Boolean)))

  async function onThumb(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) return setError('Please choose an image for the thumbnail.')
    if (f.size > 40 * 1024 * 1024) return setError('That image is over 40 MB. Resize it, or paste a link instead.')
    setError(null)
    const res = await thumbUpload.run(f) // big photos are shrunk in the browser first
    if (res) set('thumbnailUrl', res.url)
  }

  function remove() {
    if (!confirm('Delete this post and any client comments on it? This cannot be undone.')) return
    startTransition(async () => {
      const res = await deleteCalendarItem(brandSpaceId, itemId)
      if (res.ok) {
        setDirty(false)
        router.push(`/brand-spaces/${brandSpaceId}/calendar`)
        router.refresh()
      } else setError('Could not delete this post.')
    })
  }

  const row = (name: string, control: React.ReactNode) => (
    <div className="prop-row">
      <div className="prop-label">{name}</div>
      <div>{control}</div>
    </div>
  )
  const input = (key: TextKey, placeholder = '') => <input style={{ width: '100%' }} value={v[key]} placeholder={placeholder} onChange={(e) => set(key, e.target.value)} />
  const area = (key: TextKey, rows = 2, placeholder = '') => <textarea rows={rows} style={{ width: '100%' }} value={v[key]} placeholder={placeholder} onChange={(e) => set(key, e.target.value)} />
  const select = (value: string, onChange: (x: string) => void, options: { value: string; label: string }[]) => (
    <select style={{ width: '100%', maxWidth: 360 }} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  )
  const heading = (t: string, hint?: string) => (
    <div style={{ margin: '30px 0 10px' }}>
      <div className="post-h">{t}</div>
      {hint && <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>{hint}</div>}
    </div>
  )

  const statusText = error ? error : dirty ? 'Saving...' : 'All changes saved'

  return (
    <div>
      <input className="post-title" value={v.title} onChange={(e) => set('title', e.target.value)} placeholder="Untitled" aria-label="Title" />
      <div className="post-clientline">{clientLine}</div>

      <div className="post-stages" role="group" aria-label="Where this post is">
        {STAGES.map((s) => (
          <button key={s.key} type="button" className={`stage${v.status === s.key ? ' on' : ''}`} aria-pressed={v.status === s.key} onClick={() => set('status', s.key)}>
            {s.label}
          </button>
        ))}
      </div>
      {v.status === 'idea' && <p className="post-hint">Ideas stay hidden from your client until you move them to Planned.</p>}

      <div className="post-essentials">
        <label>
          <span>Platform</span>
          <select value={v.platform} onChange={(e) => set('platform', e.target.value)}>
            {Array.from(new Set([...PLATFORMS, v.platform])).map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Publish date</span>
          <input type="date" value={v.scheduledDate} onChange={(e) => set('scheduledDate', e.target.value)} />
        </label>
        <label>
          <span>Time</span>
          <input type="time" value={v.publishTime} onChange={(e) => set('publishTime', e.target.value)} />
        </label>
      </div>

      <div className="post-field">
        <label htmlFor="pf-hook">Hook <span>The first line that stops the scroll</span></label>
        <input id="pf-hook" value={v.hook} placeholder="Write the opening line" onChange={(e) => set('hook', e.target.value)} />
        {v.hookOptions.map((h, i) => (
          <div key={i} className="hook-opt">
            <input value={h} onChange={(e) => set('hookOptions', v.hookOptions.map((x, idx) => (idx === i ? e.target.value : x)))} placeholder={`Hook idea ${i + 1}`} />
            <button type="button" className="link-btn" onClick={() => set('hook', h)} disabled={!h.trim()}>{v.hook && v.hook === h ? 'In use' : 'Use this'}</button>
            <button type="button" className="link-btn" onClick={() => set('hookOptions', v.hookOptions.filter((_, idx) => idx !== i))} aria-label="Remove this hook idea">Remove</button>
          </div>
        ))}
        {v.hookOptions.length < 12 && (
          <button type="button" className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => set('hookOptions', [...v.hookOptions, ''])}>
            {v.hookOptions.length ? '+ Another hook to try' : '+ Try a few hooks'}
          </button>
        )}
      </div>

      <div className="post-field">
        <label htmlFor="pf-caption">Caption <span>Your client sees this</span></label>
        <textarea id="pf-caption" rows={5} value={v.caption} placeholder="What your audience will read" onChange={(e) => set('caption', e.target.value)} />
      </div>

      <details className="post-more">
        <summary>More details</summary>
        <div style={{ paddingTop: 8 }}>
          {row('Format', select(v.contentType, (x) => set('contentType', x), [{ value: '', label: 'Choose a format' }, ...CONTENT_TYPES.map((t) => ({ value: t.key, label: t.label }))]))}
          {row('Topic', select(v.pillar, (x) => set('pillar', x), [{ value: '', label: strategy.pillars.length ? 'No topic' : 'No topic (add some on the Strategy page)' }, ...pillarNames.map((n) => ({ value: n, label: n }))]))}
          {row('Regular show', select(v.series, (x) => set('series', x), [{ value: '', label: 'None' }, ...seriesNames.map((n) => ({ value: n, label: n }))]))}
          {row('Priority', select(v.priority, (x) => set('priority', x), PRIORITIES.map((p) => ({ value: p.key, label: p.label }))))}
          {row('Production date', <input type="date" value={v.productionDate} onChange={(e) => set('productionDate', e.target.value)} />)}
          {row('Call to action', input('cta', 'What should the viewer do next?'))}
          {row('Objective', area('objective', 2, 'What this piece is for, and who it is for'))}
          {row('Main message', input('keyMessage', 'The one thing this piece needs to communicate'))}
          {row('Success metric', input('successMetric', 'How will we know it worked?'))}
          {row('Notes', area('notes', 2, 'Team only'))}

          {heading('Content brief', type?.scriptLabel ?? 'Script or outline')}
          <textarea rows={isText ? 8 : 12} style={{ width: '100%' }} value={v.script} onChange={(e) => set('script', e.target.value)} placeholder="Write the script, outline or draft here." />

          {heading(isText ? 'Files' : 'Production')}
          {!isText && <div>{row(isVideo ? 'Production notes' : 'Design notes', area('productionNotes', 4, isVideo ? 'Filming, B-roll, props, location, editing' : 'Visuals, layout, references'))}</div>}
          {row(isVideo ? 'Video link' : 'File link', input('assetUrl', 'Google Drive set to "Anyone with the link", YouTube, or Vimeo'))}
          {!isText &&
            row(
              'Thumbnail',
              <div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input style={{ flex: '1 1 220px' }} value={v.thumbnailUrl} onChange={(e) => set('thumbnailUrl', e.target.value)} placeholder="Paste a link or upload an image" />
                  <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}>{uploading ? 'Uploading...' : 'Upload image'}</button>
                  <input ref={fileRef} type="file" accept="image/*" onChange={onThumb} style={{ display: 'none' }} />
                </div>
                {thumbUpload.item && thumbUpload.item.status !== 'done' && (
                  <div style={{ marginTop: 8, maxWidth: 360 }}>
                    <UploadBar item={thumbUpload.item} onCancel={thumbUpload.cancel} onRetry={thumbUpload.retry} onDismiss={thumbUpload.dismiss} />
                  </div>
                )}
                {v.thumbnailUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={v.thumbnailUrl} alt="Thumbnail preview" style={{ marginTop: 8, height: 96, aspectRatio: '9 / 16', objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }} />
                )}
              </div>
            )}
        </div>
      </details>

      <div className="post-foot">
        <span className={`post-status${error ? ' bad' : ''}`} role="status" aria-live="polite">{statusText}</span>
        <button type="button" className="link-btn" onClick={remove} disabled={isPending}>Delete post</button>
      </div>
    </div>
  )
}
