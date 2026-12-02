import { useEffect, useState } from 'react'
import { ensureProfile, type Profile } from './profileRemote.ts'

export type ProfileState =
  | { status: 'loading' }
  | { status: 'ready'; profile: Profile }
  | { status: 'error' }

/** Loads (or creates on first sign-in) the profile for the signed-in user. */
export function useProfile(userId: string): ProfileState {
  const [state, setState] = useState<ProfileState>({ status: 'loading' })

  useEffect(() => {
    let active = true
    setState({ status: 'loading' })
    ensureProfile()
      .then((profile) => active && setState({ status: 'ready', profile }))
      .catch((error: unknown) => {
        console.warn('Could not load the profile:', error)
        if (active) setState({ status: 'error' })
      })
    return () => {
      active = false
    }
  }, [userId])

  return state
}
