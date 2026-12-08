'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

// The colour of the glow when you are not inside a brand: it follows the time of day on your own device.
function moodColor(hour: number) {
  if (hour < 5) return '#6366f1' // deep night: indigo
  if (hour < 12) return '#ff9f43' // morning: warm amber
  if (hour < 17) return '#ff6929' // afternoon: brand orange
  if (hour < 21) return '#e8508a' // evening: rose
  return '#7c6cf0' // late: violet
}

// A soft, slowly moving glow behind everything except the sidebar.
// Inside a brand it takes that brand's colour; elsewhere it follows the time of day. Colours fade into each other as you move around.
export default function Ambient({ brands }: { brands: { id: string; color: string }[] }) {
  const pathname = usePathname()
  const [mood, setMood] = useState('#ff6929')
  useEffect(() => {
    setMood(moodColor(new Date().getHours()))
  }, [])
  const m = pathname?.match(/^\/brand-spaces\/([^/]+)/)
  const brand = m ? brands.find((b) => b.id === m[1]) : undefined
  const color = brand?.color ?? mood
  return (
    <div className="ambient" style={{ '--glow': color } as React.CSSProperties} aria-hidden="true">
      <i className="o1" />
      <i className="o2" />
      <i className="o3" />
    </div>
  )
}
