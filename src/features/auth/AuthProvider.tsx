import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { authText } from '../../config/labels.ts'
import { supabase, supabaseConfigured } from '../../lib/supabase.ts'
import { readAuthError, readProfileMeta, withoutAuthParams } from './authRules.ts'
import { AuthContext, type AuthStore, type SignedInUser } from './authContext.ts'

/**
 * Google sign-in. Google's own button gives an ID token, and Supabase checks it
 * and creates the session. Each person gets their own Epilog account.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(() => {
    if (!supabaseConfigured) return authText.configMissing
    return readAuthError(window.location.href) ? authText.googleFailed : null
  })

  useEffect(() => {
    let active = true
    // getSession also finishes a returning Google sign-in (?code=...).
    supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return
        setSession(data.session)
        if (sessionError) setError(authText.googleFailed)
      })
      .catch(() => active && setError(authText.offline))
      .finally(() => {
        if (!active) return
        setReady(true)
        const clean = withoutAuthParams(window.location.href)
        if (clean !== window.location.href) window.history.replaceState(null, '', clean)
      })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const signInWithGoogleToken = useCallback(async (idToken: string, nonce: string) => {
    setError(null)
    try {
      const { error: tokenError } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken, nonce })
      if (tokenError) {
        console.warn('Google sign-in was rejected:', tokenError.message)
        setError(authText.googleFailed)
      }
    } catch {
      setError(authText.offline)
    }
  }, [])

  const reportError = useCallback((message: string) => setError(message), [])

  const signOut = useCallback(async () => {
    const { error: signOutError } = await supabase.auth.signOut()
    // Even if the server can't be reached, the session is removed from this browser.
    if (signOutError) console.warn('Sign-out did not reach the server:', signOutError.message)
  }, [])

  const user = useMemo<SignedInUser | null>(() => {
    const u = session?.user
    return u ? { id: u.id, email: u.email ?? '', ...readProfileMeta(u.user_metadata) } : null
  }, [session])

  const store = useMemo<AuthStore>(
    () => ({ ready, user, error, signInWithGoogleToken, reportError, signOut }),
    [ready, user, error, signInWithGoogleToken, reportError, signOut],
  )
  return <AuthContext.Provider value={store}>{children}</AuthContext.Provider>
}
