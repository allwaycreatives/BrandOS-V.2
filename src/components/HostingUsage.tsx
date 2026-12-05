import { bytesLast30Days, levelFor, limitBytes } from '@/lib/usage'

// A small, plain-words meter: how much of the free hosting plan's monthly data allowance has gone through the server lately.
// It counts photos, videos and downloads sent through Brand Console (the biggest users of the allowance); Vercel's own Usage page
// has the exact figure. At 90% big downloads pause automatically so the whole app stays online.
const gb = (n: number) => (n / 1024 ** 3).toFixed(n < 10 * 1024 ** 3 ? 1 : 0)

export default async function HostingUsage() {
  const used = await bytesLast30Days()
  const limit = limitBytes()
  const level = levelFor(used)
  const pct = Math.min(100, Math.max(used > 0 ? 2 : 0, Math.round((used / limit) * 100)))
  const color = level === 'high' ? '#c0392b' : level === 'warn' ? '#b7791f' : 'var(--accent)'
  return (
    <div className="card" style={{ marginBottom: 14, padding: '14px 18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>Hosting allowance</div>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>About {gb(used)} GB of {gb(limit)} GB used in the last 30 days</div>
      </div>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Hosting allowance used" style={{ height: 6, borderRadius: 3, background: 'var(--border)', overflow: 'hidden', margin: '10px 0 8px' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 3 }} />
      </div>
      <div style={{ fontSize: 12.5, lineHeight: 1.55, color: level === 'ok' ? 'var(--text-muted)' : color }}>
        {level === 'ok' && 'This counts photos, videos and downloads sent through Brand Console. Videos in published video deliveries come straight from Google and are not counted.'}
        {level === 'warn' && 'You are using a lot of the allowance. At 90%, big downloads pause automatically so the whole app stays online. Previews keep working.'}
        {level === 'high' && 'Big downloads and videos are paused for now, so the app stays online. They come back by themselves as older days drop out of the 30-day count.'}
      </div>
    </div>
  )
}
