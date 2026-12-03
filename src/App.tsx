import { lazy, Suspense } from 'react'
import { EnvironmentBadge } from './components/EnvironmentBadge.tsx'
import { authText } from './config/labels.ts'
import { AuthProvider } from './features/auth/AuthProvider.tsx'
import { SignedInScreen } from './features/auth/SignedInScreen.tsx'
import { SignInScreen } from './features/auth/SignInScreen.tsx'
import { useAuth } from './features/auth/authContext.ts'
import { ConsentScreen } from './features/connect/ConsentScreen.tsx'
import { isConsentPath } from './features/connect/consentRules.ts'
import { appEnv } from './config/environment.ts'

/** The log with sample data, for seeing the design. Never on prod. */
const LogPreview = lazy(() => import('./features/log/LogPreview.tsx'))
const showPreview = appEnv !== 'prod' && window.location.pathname === '/preview/log'

function Screens() {
  const { ready, user } = useAuth()
  if (showPreview) {
    return (
      <Suspense fallback={null}>
        <LogPreview />
      </Suspense>
    )
  }
  if (!ready) {
    return <p className="grid min-h-dvh place-items-center text-ink/60">{authText.loading}</p>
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
