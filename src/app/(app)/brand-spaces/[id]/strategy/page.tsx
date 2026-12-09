import Link from 'next/link'
import { notFound } from 'next/navigation'
import { assertBrandSpaceAccess } from '@/lib/auth'
import { parseStrategy } from '@/lib/strategy'
import StrategyForm from './StrategyForm'

export default async function StrategyPage({ params }: { params: { id: string } }) {
  const access = await assertBrandSpaceAccess(params.id)
  if (!access) notFound()
  const { brandSpace } = access

  if (access.role === 'client') {
    return (
      <div style={{ maxWidth: 560 }}>
        <div className="topbar-greeting">Content strategy</div>
        <div className="card-empty" style={{ marginTop: 16 }}>This page is for the team.</div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 760 }}>
      <Link href={`/brand-spaces/${params.id}`} style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
        ← {brandSpace!.name}
      </Link>
      <header style={{ margin: '16px 0 40px' }}>
        <h1 className="topbar-greeting">Content strategy</h1>
        <p className="topbar-sub">Decide what you will post about, where, and how often. Your calendar then helps you stay on track.</p>
      </header>

      <div className="plan-how">
        <div><strong>Topics</strong><span>Every post in your calendar gets one, so you can see the balance.</span></div>
        <div><strong>Platforms</strong><span>Set a weekly rhythm and the calendar checks it for you.</span></div>
        <div><strong>Regular shows</strong><span>Recurring formats give people a reason to come back.</span></div>
      </div>

      <StrategyForm brandSpaceId={params.id} initial={parseStrategy(brandSpace!.strategy)} />

      <p style={{ margin: '48px 0 0', fontSize: 14, color: 'var(--text-muted)' }}>
        Already have a plan in ChatGPT? <Link href={`/brand-spaces/${params.id}/import?kind=strategy`} style={{ color: 'var(--accent-text)' }}>Paste it in here</Link>.
      </p>
    </div>
  )
}
