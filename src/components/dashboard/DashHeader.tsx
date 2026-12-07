import Greeting from './Greeting'

// The top of the dashboard: a soft glow, a greeting that fits the time of day, and one line under it.
export default function DashHeader({ name, sub }: { name?: string; sub: string }) {
  return (
    <>
      <div className="dash-glow" aria-hidden="true" />
      <header style={{ margin: '12px 0 44px' }}>
        <Greeting name={name} />
        <p className="dash-sub">{sub}</p>
      </header>
    </>
  )
}
