import { createContext, useContext } from 'react'

export interface SignedInUser {
  id: string
  email: string
  /** The name from Google, or '' when there is none. */
  name: string
  /** Google's profile picture, or null: the avatar then shows initials. */
  avatarUrl: string | null
}

export interface AuthStore {
  /** False until the saved session (or a returning Google sign-in) has been read. */
  ready: boolean
  user: SignedInUser | null
  /** A sign-in problem to show on the sign-in page, already in plain words. */
  error: string | null
  /** Signs in with the ID token from Google's button and the original (unhashed) nonce. */
  signInWithGoogleToken: (idToken: string, nonce: string) => Promise<void>
  /** Shows a sign-in problem (for example, Google's button failed to load). */
  reportError: (message: string) => void
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthStore | null>(null)

export function useAuth(): AuthStore {
  const store = useContext(AuthContext)
  if (!store) throw new Error('useAuth must be used inside <AuthProvider>')
  return store
}
