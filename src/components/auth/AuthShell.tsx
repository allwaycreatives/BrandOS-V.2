import Link from 'next/link'
import { Cormorant_Garamond } from 'next/font/google'
import BrandLogo from '@/components/BrandLogo'

const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['500'], variable: '--font-serif-auth' })

// The calm frame around sign-in and sign-up: logo, a quiet title, the form, and one small line at the bottom.
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className={serif.variable} style={{ position: 'relative', minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 'max(28px, env(safe-area-inset-top)) 24px max(24px, env(safe-area-inset-bottom))', overflow: 'hidden' }}>
      {/* a very soft glow of the brand colour, the only decoration */}
      <div aria-hidden="true" style={{ position: 'absolute', top: '-30%', left: '50%', transform: 'translateX(-50%)', width: 'min(900px, 140vw)', height: 'min(900px, 140vw)', borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,105,41,.10), rgba(255,105,41,0))', pointerEvents: 'none' }} />

      <Link href="/" aria-label="Brand Console home" style={{ position: 'relative', display: 'inline-flex', marginTop: 8 }}>
        <BrandLogo variant="full" height={44} />
      </Link>

      <main style={{ position: 'relative', flex: 1, width: '100%', maxWidth: 380, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '32px 0' }}>
        <h1 style={{ fontFamily: 'var(--font-serif-auth), Georgia, serif', fontWeight: 500, fontSize: 'clamp(36px, 9vw, 46px)', lineHeight: 1.05, letterSpacing: '-0.01em', margin: 0, textAlign: 'center' }}>{title}</h1>
        <p style={{ margin: '12px 0 34px', textAlign: 'center', fontSize: 15, lineHeight: 1.5, color: 'var(--text-secondary)' }}>{subtitle}</p>
        {children}
      </main>

      <p style={{ position: 'relative', margin: 0, fontSize: 12.5, lineHeight: 1.6, color: 'var(--text-muted)', textAlign: 'center', maxWidth: 380 }}>
        By continuing you agree to our <Link href="/terms" style={{ textDecoration: 'underline' }}>Terms</Link> and <Link href="/privacy" style={{ textDecoration: 'underline' }}>Privacy Policy</Link>.
      </p>
    </div>
  )
}
