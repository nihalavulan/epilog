import { useState } from 'react'
import { authText } from '../../config/labels.ts'
import { Wordmark } from '../../components/Wordmark.tsx'
import { useProfile } from '../profile/useProfile.ts'
import { useAuth, type SignedInUser } from './authContext.ts'

/** Shows the saved time zone, which confirms the profile exists in this environment's data. */
function ProfileLine({ userId }: { userId: string }) {
  const state = useProfile(userId)
  if (state.status === 'error') {
    return (
      <p role="alert" className="mt-4 text-sm text-red-700">
        {authText.profileFailed}
      </p>
    )
  }
  return (
    <p className="mt-4 font-mono text-xs text-ink/60">
      {state.status === 'loading' ? authText.profileLoading : `${authText.timeZone}: ${state.profile.timeZone}`}
    </p>
  )
}

export function SignedInScreen({ user }: { user: SignedInUser }) {
  const { signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  async function leave() {
    setSigningOut(true)
    await signOut()
    setSigningOut(false)
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <Wordmark className="h-10 w-auto self-start" />
      <p className="mt-10 font-mono text-xs uppercase tracking-wide text-ink/60">{authText.signedInAs}</p>
      <p className="mt-1 break-all font-mono text-base">{user.email}</p>
      <ProfileLine userId={user.id} />
      <p className="mt-6 text-base leading-relaxed text-ink/75">{authText.signedInBody}</p>
      <button
        type="button"
        onClick={leave}
        disabled={signingOut}
        className="mt-10 h-11 self-start rounded-lg bg-indigo px-5 font-medium text-paper transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo disabled:opacity-60"
      >
        {signingOut ? authText.signingOut : authText.signOut}
      </button>
    </main>
  )
}
