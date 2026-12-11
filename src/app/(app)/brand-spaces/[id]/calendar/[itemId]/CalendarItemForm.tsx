'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import UploadBar from '@/components/UploadBar'
import BrandDot from '@/components/BrandDot'
import { useFileUpload } from '@/lib/useFileUpload'
import { brandColor } from '@/lib/brandColor'
import { updateCalendarItemDetails, deleteCalendarItem, type ItemDetails } from '../actions'
import { PLATFORMS } from '../../campaigns/constants'
import { CONTENT_TYPES, PRIORITIES, typeOf } from '@/lib/contentOptions'
import { setDirty } from '@/lib/dirtyFlag'
import type { Strategy } from '@/lib/strategy'
import ScriptStudio, { countWords, spokenTime } from './ScriptStudio'

const STAGES = [
  { key: 'idea', label: 'Idea' },
  { key: 'planned', label: 'Planned' },
  { key: 'in_production', label: 'In production' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'published', label: 'Published' },
]
const TABS = [
  { key: 'post', label: 'Post' },
  { key: 'script', label: 'Script' },
  { key: 'production', label: 'Production' },
  { key: 'details', label: 'Details' },
] as const
type Tab = (typeof TABS)[number]['key']

// How long a caption can be before the platform cuts it off.
const CAPTION_LIMIT: Record<string, number> = { Instagram: 2200, TikTok: 2200, YouTube: 5000, LinkedIn: 3000, X: 280 }

type TextKey = 'hook' | 'cta' | 'objective' | 'keyMessage' | 'caption' | 'successMetric' | 'notes' | 'script' | 'productionNotes' | 'assetUrl'

// A text box that grows as you write, so you never scroll inside a tiny box.
function AutoTextarea({ value, onChange, minRows = 4, id, placeholder, className }: { value: string; onChange: (v: string) => void; minRows?: number; id?: string; placeholder?: string; className?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight + 2, Math.round(window.innerHeight * 0.62))}px`
  }, [value])
  return <textarea ref={ref} id={id} rows={minRows} className={className} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
}

// One post. Four tabs keep each part roomy: Post, Script, Production, Details. It saves by itself a moment after you stop typing.
export default function CalendarItemForm({ brandSpaceId, brandName, itemId, initial, strategy, clientLine }: { brandSpaceId: string; brandName: string; itemId: string; initial: ItemDetails; strategy: Strategy; clientLine: string }) {
  const router = useRouter()
  const [v, setV] = useState(initial)
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(initial))
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('post')
  const [studio, setStudio] = useState<null | 'write' | 'read'>(null)
  const thumbUpload = useFileUpload()
  const uploading = thumbUpload.uploading
  const fileRef = useRef<HTMLInputElement>(null)
  const first = useRef(true)
  const set = <K extends keyof ItemDetails>(key: K, val: ItemDetails[K]) => setV((x) => ({ ...x, [key]: val }))
  const hex = brandColor(brandName)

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
  const scriptLabel = type?.scriptLabel ?? 'Script or outline'
  const pillarNames = Array.from(new Set([...strategy.pillars.map((p) => p.name), v.pillar].filter(Boolean)))
  const seriesNames = Array.from(new Set([...strategy.series.filter((s) => !v.pillar || !s.pillar || s.pillar === v.pillar).map((s) => s.name), v.series].filter(Boolean)))
  const words = countWords(v.script)
  const limit = CAPTION_LIMIT[v.platform]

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

  const statusText = error ? error : dirty ? 'Saving...' : 'All changes saved'

  return (
    <div className="post-wrap">
      <div className="post-glow" style={{ '--glow': hex } as React.CSSProperties} aria-hidden="true" />

      <div className="post-top">
        <span className="post-brand"><BrandDot size={9} color={hex} />{brandName}</span>
        {/* a normal link (not a soft navigation) so it opens the page instead of this panel */}
        <a className="post-full" href={`/brand-spaces/${brandSpaceId}/calendar/${itemId}`} title="Open this post as a full page">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></svg>
          Full page
        </a>
      </div>

      <input className="post-title" value={v.title} onChange={(e) => set('title', e.target.value)} placeholder="Untitled" aria-label="Title" />
      <div className="post-clientline">{clientLine}</div>

      <div className="qc-tabs post-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={`qc-tab${tab === t.key ? ' on' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'post' && (
        <div className="post-pane">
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
            <AutoTextarea id="pf-caption" minRows={7} className="caption-area" value={v.caption} placeholder="What your audience will read" onChange={(x) => set('caption', x)} />
            <div className={`caption-count${limit && v.caption.length > limit ? ' over' : ''}`}>
              {limit ? `${v.caption.length} of ${limit} for ${v.platform}` : `${v.caption.length} characters`}
            </div>
          </div>
        </div>
      )}

      {tab === 'script' && (
        <div className="post-pane">
          <div className="script-head">
            <div>
              <div className="post-h">{scriptLabel}</div>
              <div className="script-meta">{words === 0 ? 'Nothing written yet' : `${words} ${words === 1 ? 'word' : 'words'}, about ${spokenTime(words)} spoken`}</div>
            </div>
            <div className="script-actions">
              <button type="button" onClick={() => setStudio('write')}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></svg>
                Expand
              </button>
              <button type="button" className="primary" onClick={() => setStudio('read')} disabled={!v.script.trim()} title={v.script.trim() ? 'Big scrolling text for when you are filming' : 'Write a script first'}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m8 5.5 11 6.5-11 6.5z" /></svg>
                Teleprompter
              </button>
            </div>
          </div>
          <AutoTextarea minRows={16} className="script-area" value={v.script} placeholder={`Write your ${scriptLabel.toLowerCase()} here. When you are ready to film, press Teleprompter and it scrolls for you.`} onChange={(x) => set('script', x)} />
        </div>
      )}

      {tab === 'production' && (
        <div className="post-pane">
          {!isText && <div>{row(isVideo ? 'Production notes' : 'Design notes', area('productionNotes', 5, isVideo ? 'Filming, B-roll, props, location, editing' : 'Visuals, layout, references'))}</div>}
          {row('Production date', <input type="date" value={v.productionDate} onChange={(e) => set('productionDate', e.target.value)} />)}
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
      )}

      {tab === 'details' && (
        <div className="post-pane">
          {row('Format', select(v.contentType, (x) => set('contentType', x), [{ value: '', label: 'Choose a format' }, ...CONTENT_TYPES.map((t) => ({ value: t.key, label: t.label }))]))}
          {row('Topic', select(v.pillar, (x) => set('pillar', x), [{ value: '', label: strategy.pillars.length ? 'No topic' : 'No topic (add some on the Strategy page)' }, ...pillarNames.map((n) => ({ value: n, label: n }))]))}
          {row('Regular show', select(v.series, (x) => set('series', x), [{ value: '', label: 'None' }, ...seriesNames.map((n) => ({ value: n, label: n }))]))}
          {row('Priority', select(v.priority, (x) => set('priority', x), PRIORITIES.map((p) => ({ value: p.key, label: p.label }))))}
          {row('Call to action', input('cta', 'What should the viewer do next?'))}
          {row('Objective', area('objective', 2, 'What this piece is for, and who it is for'))}
          {row('Main message', input('keyMessage', 'The one thing this piece needs to communicate'))}
          {row('Success metric', input('successMetric', 'How will we know it worked?'))}
          {row('Notes', area('notes', 3, 'Team only'))}
        </div>
      )}

      <div className="post-foot">
        <span className={`post-status${error ? ' bad' : ''}`} role="status" aria-live="polite">{statusText}</span>
        <button type="button" className="link-btn" onClick={remove} disabled={isPending}>Delete post</button>
      </div>

      {studio && <ScriptStudio title={v.title} label={scriptLabel} value={v.script} onChange={(x) => set('script', x)} startMode={studio} onClose={() => setStudio(null)} />}
    </div>
  )
}
