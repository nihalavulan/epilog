import { useState } from 'react'
import { authText } from '../../config/labels.ts'
import { Wordmark } from '../../components/Wordmark.tsx'
import { useAuth, type SignedInUser } from './authContext.ts'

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
