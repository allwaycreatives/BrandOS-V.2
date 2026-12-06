import { SignUp } from '@clerk/nextjs'
import AuthShell from '@/components/auth/AuthShell'
import { authAppearance } from '@/components/auth/authAppearance'

export default function Page() {
  return (
    <AuthShell title="Create your account" subtitle="Start with Brand Console. It only takes a minute.">
      <SignUp appearance={authAppearance} />
    </AuthShell>
  )
}
