'use client'

import { useState, useTransition } from 'react'
import { selectBrandKitItem } from './actions'

type PlatformKitContent = {
  bio: string
  tagline: string
  profilePicture: string
  highlights?: string[]
}

// One idea for a platform: the tagline up top, the bio underneath. Choose it, or copy the bio.
export default function OptionButton({
  brandSpaceId,
  itemId,
  platform,
  content,
  isSelected,
}: {
  brandSpaceId: string
  itemId: string
  platform: string
  content: PlatformKitContent
  isSelected: boolean
}) {
  const [isPending, startTransition] = useTransition()
  const [copied, setCopied] = useState(false)

  async function copy() {
    try { await navigator.clipboard.writeText(content.bio) } catch { /* ignore */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 1400)
  }

  return (
    <article className="opt" data-chosen={isSelected || undefined} style={{ opacity: isPending ? 0.6 : 1 }}>
      {content.tagline && <p className="opt-tag">{content.tagline}</p>}
      <p className="opt-bio">{content.bio}</p>
      {content.profilePicture && <p className="opt-note">Profile picture: {content.profilePicture}</p>}
      {content.highlights && content.highlights.length > 0 && <p className="opt-note">Highlights: {content.highlights.join(', ')}</p>}
      <div className="opt-foot">
        <button type="button" className={`opt-choose${isSelected ? ' on' : ''}`} disabled={isPending} aria-pressed={isSelected} onClick={() => startTransition(() => selectBrandKitItem(brandSpaceId, itemId, platform))}>
          {isSelected ? '✓ Chosen' : 'Choose this one'}
        </button>
        <button type="button" className="bk-link" onClick={copy}>{copied ? 'Copied' : 'Copy bio'}</button>
      </div>
    </article>
  )
}
