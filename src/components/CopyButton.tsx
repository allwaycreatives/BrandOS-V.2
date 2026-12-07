'use client'
import { useEffect, useRef, useState } from 'react'

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}

function useCopied() {
  const [done, setDone] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  const run = async (text: string) => {
    if (await copyText(text)) {
      setDone(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setDone(false), 1800)
    }
  }
  return { done, run }
}

const CopyIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="11" height="11" rx="2.6" />
    <path d="M15 9V6.6A2.6 2.6 0 0 0 12.4 4H6.6A2.6 2.6 0 0 0 4 6.6v5.8A2.6 2.6 0 0 0 6.6 15H9" />
  </svg>
)
const CheckIcon = () => (
  <svg className="copy-pop" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
)

// A small icon-only copy button with a tooltip, like the one under a chat answer.
export function CopyIconButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const { done, run } = useCopied()
  return (
    <button type="button" className={`copy-btn${done ? ' done' : ''}`} data-tip={done ? 'Copied' : label} aria-label={done ? 'Copied' : label} onClick={() => run(text)}>
      {done ? <CheckIcon /> : <CopyIcon />}
    </button>
  )
}

// A labelled button that copies a whole block of text.
export function CopyAllButton({ text, label = 'Copy all' }: { text: string; label?: string }) {
  const { done, run } = useCopied()
  return (
    <button type="button" className={`copy-all${done ? ' done' : ''}`} onClick={() => run(text)}>
      {done ? <CheckIcon /> : <CopyIcon />}
      <span>{done ? 'Copied' : label}</span>
    </button>
  )
}
