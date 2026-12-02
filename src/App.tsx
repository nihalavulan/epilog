import { EnvironmentBadge } from './components/EnvironmentBadge.tsx'
import { authText } from './config/labels.ts'
import { AuthProvider } from './features/auth/AuthProvider.tsx'
import { SignedInScreen } from './features/auth/SignedInScreen.tsx'
import { SignInScreen } from './features/auth/SignInScreen.tsx'
import { useAuth } from './features/auth/authContext.ts'
import { ConsentScreen } from './features/connect/ConsentScreen.tsx'
import { isConsentPath } from './features/connect/consentRules.ts'

function Screens() {
  const { ready, user } = useAuth()
  if (!ready) {
    return <p className="grid min-h-dvh place-items-center font-mono text-sm text-ink/60">{authText.loading}</p>
  }
  if (isConsentPath(window.location.pathname)) return <ConsentScreen />
  return user ? <SignedInScreen user={user} /> : <SignInScreen />
}

export default function App() {
  return (
    <AuthProvider>
      <EnvironmentBadge />
      <Screens />
    </AuthProvider>
  )
}
