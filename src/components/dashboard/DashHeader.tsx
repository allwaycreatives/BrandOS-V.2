import { Cormorant_Garamond } from 'next/font/google'

const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['500'], variable: '--font-serif-dash' })

// The top of the dashboard: a large quiet greeting and one line under it.
export default function DashHeader({ greeting, sub }: { greeting: string; sub: string }) {
  return (
    <header className={serif.variable} style={{ margin: '12px 0 44px' }}>
      <h1 className="dash-greeting">{greeting}</h1>
      <p className="dash-sub">{sub}</p>
    </header>
  )
}
