import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@clerk/nextjs/server'
import { Cormorant_Garamond } from 'next/font/google'
import { LegalFooter } from '@/components/LegalPage'
import BrandLogo from '@/components/BrandLogo'
import { APP_NAME } from '@/lib/legal'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: `${APP_NAME}: the operating system for creative brands`,
  description: `${APP_NAME} helps creatives discover their brand, manage their work, get client approvals, and deliver photos and videos in full quality, all in one place.`,
}

const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-serif-home' })
const SERIF = "var(--font-serif-home), Georgia, 'Times New Roman', serif"

const FEATURES = [
  { title: 'Brand discovery & strategy', text: 'Guided questions that turn a vague idea into a clear brand: positioning, voice and a brand kit you can actually use.' },
  { title: 'Projects, tasks & campaigns', text: 'Plan the work, assign it, and see what is due. One calm place for every brand you look after.' },
  { title: 'Content calendar', text: 'Schedule what goes out and when, and keep ideas parked until they are ready.' },
  { title: 'Client reviews & approvals', text: 'Send work for review with one private link. Clients comment and approve without needing an account.' },
  { title: 'Photo & video delivery', text: 'Deliver full-quality photos and videos, even gigabytes of them, in a beautiful gallery with a passcode, expiry date and one-click download.' },
  { title: 'Boards', text: 'Mood boards and shot lists to get everyone on the same page before the work begins.' },
]

const WRAP: React.CSSProperties = { maxWidth: 1040, margin: '0 auto', padding: '0 clamp(20px, 5vw, 32px)' }

export default function HomePage() {
  // People who are signed in go straight to their dashboard; everyone else sees this page.
  const { userId } = auth()
  if (userId) redirect('/dashboard')

  return (
    <div className={serif.variable} style={{ position: 'relative', overflow: 'hidden' }}>
      {/* one very soft glow of the brand colour: the only decoration on the page */}
      <div aria-hidden="true" style={{ position: 'absolute', top: '-18%', left: '50%', transform: 'translateX(-50%)', width: 'min(1100px, 150vw)', height: 'min(1100px, 150vw)', borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,105,41,.09), rgba(255,105,41,0))', pointerEvents: 'none' }} />

      <div style={{ ...WRAP, position: 'relative' }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'max(24px, env(safe-area-inset-top)) 0 0', minHeight: 72 }}>
          <BrandLogo variant="full" height={44} alt={APP_NAME} />
          <nav style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 15 }}>
            <Link href="/sign-in" style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>Sign in</Link>
            <Link href="/sign-up" style={{ padding: '12px 20px', borderRadius: 999, background: 'var(--accent)', color: '#000', fontWeight: 600 }}>Get started</Link>
          </nav>
        </header>

        <section style={{ minHeight: 'min(76dvh, 720px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '56px 0' }}>
          <h1 style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 'clamp(46px, 9.5vw, 92px)', lineHeight: 1.0, letterSpacing: '-0.015em', margin: 0, maxWidth: 840, textWrap: 'balance' }}>
            The operating system for creative brands.
          </h1>
          <p style={{ fontSize: 'clamp(17px, 2.4vw, 22px)', lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.82, maxWidth: 660, margin: '30px 0 44px', textWrap: 'balance' }}>
            Discover your brand, manage the work, get client approvals, and deliver photos and videos in full quality, all in one place.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', width: '100%' }}>
            <Link href="/sign-up" style={{ minWidth: 200, textAlign: 'center', padding: '15px 28px', borderRadius: 999, background: 'var(--accent)', color: '#000', fontWeight: 600, fontSize: 16 }}>Create your account</Link>
            <Link href="/sign-in" style={{ minWidth: 120, textAlign: 'center', padding: '15px 28px', borderRadius: 999, border: '1px solid var(--border-strong)', fontSize: 16 }}>Sign in</Link>
          </div>
        </section>

        {/* what it does: plain text with hairlines, no boxes or icons */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', columnGap: 48, padding: 'clamp(24px, 5vw, 56px) 0' }}>
          {FEATURES.map((f) => (
            <div key={f.title} style={{ borderTop: '1px solid var(--border)', padding: '28px 0 36px' }}>
              <h2 style={{ fontSize: 17, fontWeight: 600, margin: '0 0 10px' }}>{f.title}</h2>
              <p style={{ fontSize: 15.5, lineHeight: 1.65, color: 'var(--text-secondary)', margin: 0 }}>{f.text}</p>
            </div>
          ))}
        </section>

        <section id="google-drive" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 'clamp(20px, 4vw, 56px)', borderTop: '1px solid var(--border)', padding: 'clamp(40px, 7vw, 80px) 0' }}>
          <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(32px, 4.6vw, 46px)', fontWeight: 500, lineHeight: 1.08, letterSpacing: '-0.01em', margin: 0 }}>Your files stay in your Google Drive</h2>
          <div>
            <p style={{ fontSize: 16, lineHeight: 1.75, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
              When you deliver photos and videos, you can connect your own Google Drive so the files are kept in your space, not ours. {APP_NAME} asks only for permission to the files and folders it creates itself (a “Brand Console Galleries” folder), so it can never see the rest of your Drive. Your clients download through a private, branded {APP_NAME} link, and you stay in control with a passcode, an expiry date and a download switch.
            </p>
            <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--text-muted)', margin: 0 }}>
              Read exactly how we handle Google data in our <Link href="/privacy#google" style={{ color: 'var(--text-primary)', textDecoration: 'underline' }}>Privacy Policy</Link>.
            </p>
          </div>
        </section>

        <LegalFooter />
      </div>
    </div>
  )
}
