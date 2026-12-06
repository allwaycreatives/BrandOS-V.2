// How Clerk's sign-in and sign-up forms look on Brand Console: calm, spacious, no box around the form.
// Colours come from the site's own theme variables, so dark and light both work.
export const authAppearance = {
  variables: {
    colorPrimary: '#ff6929',
    colorBackground: 'transparent',
    colorText: 'var(--text-primary)',
    colorTextSecondary: 'var(--text-secondary)',
    colorInputText: 'var(--text-primary)',
    colorInputBackground: 'transparent',
    colorNeutral: 'var(--text-primary)',
    borderRadius: '12px',
    fontFamily: 'var(--font-inter), -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: '15px',
  },
  elements: {
    rootBox: { width: '100%' },
    cardBox: { width: '100%', boxShadow: 'none', border: 'none', background: 'transparent' },
    card: { boxShadow: 'none', border: 'none', background: 'transparent', padding: 0, gap: 22 },
    // we show our own title above the form
    header: { display: 'none' },
    socialButtonsBlockButton: {
      height: 48,
      border: '1px solid var(--border-strong)',
      background: 'transparent',
      boxShadow: 'none',
    },
    socialButtonsBlockButtonText: { fontWeight: 500 },
    dividerLine: { background: 'var(--border)' },
    dividerText: { color: 'var(--text-muted)', fontSize: 13 },
    formFieldLabel: { color: 'var(--text-secondary)', fontSize: 13, fontWeight: 400 },
    formFieldInput: {
      height: 48,
      border: '1px solid var(--border-strong)',
      background: 'transparent',
      boxShadow: 'none',
      fontSize: 16, // 16px stops phones from zooming in when you tap a field
    },
    formButtonPrimary: {
      height: 48,
      background: 'var(--accent)',
      color: '#000',
      fontWeight: 600,
      fontSize: 15,
      textTransform: 'none',
      boxShadow: 'none',
    },
    footerActionText: { color: 'var(--text-secondary)' },
    footerActionLink: { color: 'var(--text-primary)', fontWeight: 500, textDecoration: 'underline' },
    identityPreview: { border: '1px solid var(--border-strong)', background: 'transparent' },
  },
} as const
