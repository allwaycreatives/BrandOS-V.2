'use client'

import { useEffect, useRef, useState } from 'react'
import Menu from '@/components/Menu'
import UploadBar from '@/components/UploadBar'
import { useFileUpload } from '@/lib/useFileUpload'
import { FONT_FILE_TYPES, FONT_ROLES, LIMITS, LOGO_KINDS, POPULAR_FONTS, fontFaceCss, fontHref, type Identity } from '@/lib/brandIdentity'
import { saveIdentity } from './identityActions'

type Suggestions = { colors: { hex: string; name: string }[]; logos: string[]; fonts: string[] }
type Status = 'idle' | 'saving' | 'saved' | 'error'

// The brand's look in one place: logo, colours, fonts. Changes save by themselves.
export default function IdentityEditor({ brandSpaceId, initial, suggestions }: { brandSpaceId: string; initial: Identity; suggestions: Suggestions }) {
  const [id, setId] = useState<Identity>(initial)
  const [status, setStatus] = useState<Status>('idle')
  const [copied, setCopied] = useState<string | null>(null)
  const [fontText, setFontText] = useState('')
  const first = useRef(true)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const upload = useFileUpload()
  const fontUp = useFileUpload({ compress: false })
  const [fontMsg, setFontMsg] = useState<string | null>(null)

  // Save a moment after the last change.
  useEffect(() => {
    if (first.current) { first.current = false; return }
    setStatus('saving')
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      const res = await saveIdentity(brandSpaceId, id)
      setStatus(res.ok ? 'saved' : 'error')
    }, 700)
    return () => clearTimeout(timer.current)
  }, [id, brandSpaceId])

  // Make the chosen fonts available so the previews show the real thing.
  useEffect(() => {
    const href = fontHref(id.fonts.filter((f) => !f.url).map((f) => f.name))
    let link = document.getElementById('bk-fonts') as HTMLLinkElement | null
    if (href) {
      if (!link) { link = document.createElement('link'); link.id = 'bk-fonts'; link.rel = 'stylesheet'; document.head.appendChild(link) }
      if (link.href !== href) link.href = href
    } else link?.remove()
    let st = document.getElementById('bk-faces') as HTMLStyleElement | null
    if (!st) { st = document.createElement('style'); st.id = 'bk-faces'; document.head.appendChild(st) }
    st.textContent = fontFaceCss(id.fonts)
  }, [id.fonts])

  const set = (patch: Partial<Identity>) => setId((cur) => ({ ...cur, ...patch }))
  const copy = async (text: string, key: string) => {
    try { await navigator.clipboard.writeText(text) } catch { /* the page still shows the value */ }
    setCopied(key)
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 1400)
  }

  async function addLogo(file: File | undefined) {
    if (!file || id.logos.length >= LIMITS.logos) return
    const res = await upload.run(file)
    if (res) {
      set({ logos: [...id.logos, { url: res.url, name: file.name.replace(/\.[^.]+$/, '').slice(0, 60), kind: id.logos.length === 0 ? 'Main' : 'Alternate' }] })
      upload.dismiss()
    }
  }
  async function addFontFile(file: File | undefined) {
    if (!file) return
    const ext = (file.name.split('.').pop() || '').toLowerCase()
    const type = FONT_FILE_TYPES[ext]
    if (!type) return setFontMsg('Please choose a .woff2, .woff, .ttf or .otf file.')
    if (id.fonts.length >= LIMITS.fonts) return
    setFontMsg(null)
    const res = await fontUp.run(new File([file], file.name, { type }))
    if (res) {
      const name = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/[^\w\s]/g, '').trim().slice(0, 60) || 'Brand font'
      set({ fonts: [...id.fonts, { name, role: id.fonts.length === 0 ? 'Headings' : 'Body', url: res.url }] })
      fontUp.dismiss()
    }
  }
  const addColor = (hex: string, name = '') => id.colors.length < 16 && set({ colors: [...id.colors, { hex, name }] })
  const addFont = (name: string) => {
    const n = name.trim()
    if (!n || id.fonts.length >= 6 || id.fonts.some((f) => f.name.toLowerCase() === n.toLowerCase())) return
    set({ fonts: [...id.fonts, { name: n, role: id.fonts.length === 0 ? 'Headings' : id.fonts.length === 1 ? 'Body' : 'Accent' }] })
    setFontText('')
  }

  const newColors = suggestions.colors.filter((s) => !id.colors.some((c) => c.hex === s.hex))
  const newLogos = suggestions.logos.filter((u) => !id.logos.some((l) => l.url === u))
  const foundFonts = suggestions.fonts.filter((n) => !id.fonts.some((f) => f.name.toLowerCase() === n.toLowerCase()))
  const moreFonts = POPULAR_FONTS.filter((n) => !id.fonts.some((f) => f.name.toLowerCase() === n.toLowerCase()) && !foundFonts.includes(n)).slice(0, 8)

  return (
    <div className="bk">
      {(id.logos.length + id.colors.length + id.fonts.length > 0) && (
        <a className="bk-download" href={`/api/brand-kit/${brandSpaceId}/download`} download>Download kit</a>
      )}
      <p className={`bk-status${status === 'error' ? ' is-error' : ''}`} role="status" aria-live="polite">
        {status === 'saving' && 'Saving…'}
        {status === 'saved' && 'Saved'}
        {status === 'error' && <>Could not save. <button type="button" className="bk-link" onClick={() => setId({ ...id })}>Try again</button></>}
      </p>

      {/* Logo */}
      <section className="dash-section">
        <div className="dash-h"><h2>Logo</h2></div>
        <div className="bk-logos">
          {id.logos.map((l, i) => (
            <figure key={l.url} className="bk-logo">
              <div className="bk-logo-faces">
                <div className="bk-face bk-dark"><img src={l.url} alt={l.name ? `${l.name} on dark` : 'Logo on dark'} /></div>
                <div className="bk-face bk-light"><img src={l.url} alt="" /></div>
              </div>
              <figcaption>
                <input className="bk-bare" aria-label="Logo name" placeholder="Name this logo" value={l.name} maxLength={80} onChange={(e) => set({ logos: id.logos.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                <div className="bk-logorow">
                  <select aria-label={`What kind of logo ${l.name || 'this'} is`} value={l.kind} onChange={(e) => set({ logos: id.logos.map((x, j) => (j === i ? { ...x, kind: e.target.value as typeof l.kind } : x)) })}>
                    {LOGO_KINDS.map((k) => <option key={k}>{k}</option>)}
                  </select>
                  <Menu label={`More for ${l.name || 'logo'}`} iconOnly align="right">
                    <a href={l.url} target="_blank" rel="noreferrer" download>Open or download</a>
                    <button type="button" className="danger" onClick={() => set({ logos: id.logos.filter((_, j) => j !== i) })}>Remove</button>
                  </Menu>
                </div>
              </figcaption>
            </figure>
          ))}
          {id.logos.length < LIMITS.logos && (
            <label className="bk-add" aria-label="Add a logo">
              <input type="file" accept="image/*" hidden onChange={(e) => { addLogo(e.target.files?.[0]); e.target.value = '' }} />
              <span className="bk-plus" aria-hidden="true">+</span>
              {id.logos.length === 0 ? 'Add your logo' : 'Add another'}
            </label>
          )}
        </div>
        {upload.item && <div style={{ marginTop: 12, maxWidth: 420 }}><UploadBar item={upload.item} onCancel={upload.cancel} onRetry={() => { upload.retry() }} onDismiss={upload.dismiss} /></div>}
        {newLogos.length > 0 && id.logos.length < LIMITS.logos && (
          <div className="bk-found">
            <Menu label="Pick one from your boards">
              <div className="bk-pick">
                {newLogos.slice(0, 12).map((u) => (
                  <button key={u} type="button" aria-label="Use this image as a logo" onClick={() => set({ logos: [...id.logos, { url: u, name: '', kind: id.logos.length === 0 ? 'Main' : 'Alternate' }] })}><img src={u} alt="" /></button>
                ))}
              </div>
            </Menu>
          </div>
        )}
      </section>

      {/* Colours */}
      <section className="dash-section">
        <div className="dash-h">
          <h2>Colours</h2>
          {id.colors.length > 1 && (
            <button type="button" className="bk-link" onClick={() => copy(id.colors.map((c) => `${c.name ? c.name + ' ' : ''}${c.hex.toUpperCase()}`).join('\n'), 'all')}>
              {copied === 'all' ? 'Copied' : 'Copy all'}
            </button>
          )}
        </div>
        <div className="bk-colors">
          {id.colors.map((c, i) => (
            <div key={i} className="bk-color">
              <label className="bk-swatch" style={{ background: c.hex }} aria-label={`Change colour ${c.name || c.hex}`}>
                <input type="color" value={c.hex} onChange={(e) => set({ colors: id.colors.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)) })} />
              </label>
              <input className="bk-bare" aria-label="Colour name" placeholder="Name" value={c.name} maxLength={40} onChange={(e) => set({ colors: id.colors.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
              <div className="bk-hexrow">
                <button type="button" className="bk-hex" onClick={() => copy(c.hex.toUpperCase(), `c${i}`)} title="Tap to copy">{copied === `c${i}` ? 'Copied' : c.hex.toUpperCase()}</button>
                <Menu label={`More for ${c.name || c.hex}`} iconOnly align="right">
                  <button type="button" className="danger" onClick={() => set({ colors: id.colors.filter((_, j) => j !== i) })}>Remove</button>
                </Menu>
              </div>
            </div>
          ))}
          {id.colors.length < 16 && (
            <button type="button" className="bk-add bk-add-color" onClick={() => addColor('#ff6929')} aria-label="Add a colour">
              <span className="bk-plus" aria-hidden="true">+</span>Add colour
            </button>
          )}
        </div>
        {newColors.length > 0 && (
          <div className="bk-found">
            <p className="bk-hint">Found on your boards. Tap to add.</p>
            <div className="bk-chips">
              {newColors.slice(0, 12).map((s) => (
                <button key={s.hex} type="button" className="bk-chip" onClick={() => addColor(s.hex, s.name)}>
                  <i style={{ background: s.hex }} aria-hidden="true" /> {s.name || s.hex.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Fonts */}
      <section className="dash-section">
        <div className="dash-h"><h2>Fonts</h2></div>
        <div className="bk-fonts">
          {id.fonts.map((f, i) => (
            <div key={f.name} className="bk-font">
              <div className="bk-sample" style={{ fontFamily: `'${f.name}', Inter, sans-serif` }}>
                <span className="aa" aria-hidden="true">Aa</span>
                <span className="line">The quick brown fox jumps over the lazy dog</span>
              </div>
              <div className="bk-fontrow">
                <strong>{f.name}{f.url && <span className="bk-file"> uploaded file</span>}</strong>
                <select aria-label={`Where ${f.name} is used`} value={f.role} onChange={(e) => set({ fonts: id.fonts.map((x, j) => (j === i ? { ...x, role: e.target.value as typeof f.role } : x)) })}>
                  {FONT_ROLES.map((r) => <option key={r}>{r}</option>)}
                </select>
                <Menu label={`More for ${f.name}`} iconOnly align="right">
                  <button type="button" className="danger" onClick={() => set({ fonts: id.fonts.filter((_, j) => j !== i) })}>Remove</button>
                </Menu>
              </div>
            </div>
          ))}
        </div>
        {id.fonts.length < 6 && (
          <>
            <div className="new-row" style={{ marginTop: id.fonts.length ? 18 : 0, maxWidth: 440 }}>
              <input value={fontText} placeholder="Type a font name" aria-label="Font name" maxLength={60} onChange={(e) => setFontText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addFont(fontText)} style={{ flex: '1 1 200px' }} />
              <button type="button" className="primary" onClick={() => addFont(fontText)} disabled={!fontText.trim()}>Add</button>
            </div>
            <label className="bk-link bk-fontfile">
              <input type="file" accept=".woff2,.woff,.ttf,.otf" hidden onChange={(e) => { addFontFile(e.target.files?.[0]); e.target.value = '' }} />
              Or upload a font file
            </label>
            {fontMsg && <p className="bk-hint" role="alert" style={{ color: '#eb5757' }}>{fontMsg}</p>}
            {fontUp.item && <div style={{ marginTop: 8, maxWidth: 420 }}><UploadBar item={fontUp.item} onCancel={fontUp.cancel} onRetry={() => { fontUp.retry() }} onDismiss={fontUp.dismiss} /></div>}
            <div className="bk-found">
              <p className="bk-hint">{foundFonts.length ? 'Found on your boards, or pick a popular one.' : 'Or tap a popular one.'}</p>
              <div className="bk-chips">
                {[...foundFonts, ...moreFonts].map((n) => <button key={n} type="button" className="bk-chip" onClick={() => addFont(n)}>{n}</button>)}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
