'use client'
import { useEffect, useState } from 'react'

// "Good morning, Shemaya". Uses the clock on the person's own device, so it is right wherever they are.
function phrase(hour: number, name?: string) {
  const n = name ? `, ${name}` : ''
  if (hour < 5) return name ? `Still up, ${name}?` : 'Still up?'
  if (hour < 12) return `Good morning${n}`
  if (hour < 17) return `Good afternoon${n}`
  return `Good evening${n}`
}

export default function Greeting({ name }: { name?: string }) {
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    setText(phrase(new Date().getHours(), name))
  }, [name])
  return (
    <h1 className={`dash-greeting${text ? ' ready' : ''}`}>
      {text ?? (name ? `Welcome, ${name}` : 'Welcome')}
    </h1>
  )
}
