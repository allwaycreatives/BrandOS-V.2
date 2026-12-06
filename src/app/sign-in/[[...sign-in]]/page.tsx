import { SignIn } from '@clerk/nextjs'
import AuthShell from '@/components/auth/AuthShell'
import { authAppearance } from '@/components/auth/authAppearance'

export default function Page() {
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to continue to Brand Console.">
      <SignIn appearance={authAppearance} />
    </AuthShell>
  )
}
