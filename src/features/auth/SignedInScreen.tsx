import { useCallback, useState } from 'react'
import { mcpUrl } from '../../config/environment.ts'
import { authText, connectText, logText } from '../../config/labels.ts'
import { Wordmark } from '../../components/Wordmark.tsx'
import { LogView } from '../log/LogView.tsx'
import { useProfile } from '../profile/useProfile.ts'
import { useAuth, type SignedInUser } from './authContext.ts'

/** The one-time steps to connect an AI app, with this environment's MCP address. */
function ConnectSteps({ open }: { open: boolean }) {
  return (
    <details open={open} className="mt-12 border-t border-ink/10 pt-6">
      <summary className="cursor-pointer font-serif text-xl">{connectText.connectTitle}</summary>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-base leading-relaxed text-ink/75">
        {connectText.connectSteps.map((step, i) => (
          <li key={step}>
            {step}
            {i === 1 && <code className="mt-1 block break-all rounded-md bg-ink/5 px-2 py-1 font-mono text-sm text-ink select-all">{mcpUrl}</code>}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-base leading-relaxed text-ink/75">{connectText.connectAfter}</p>
    </details>
  )
}

export function SignedInScreen({ user }: { user: SignedInUser }) {
  const { signOut } = useAuth()
  const profile = useProfile(user.id)
  const [signingOut, setSigningOut] = useState(false)
  const [hasEntries, setHasEntries] = useState<boolean | null>(null)
  const onLoaded = useCallback((has: boolean) => setHasEntries(has), [])

  async function leave() {
    setSigningOut(true)
    await signOut()
    setSigningOut(false)
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex items-center justify-between gap-4 pr-14">
        <Wordmark className="h-9 w-auto" />
        <button
          type="button"
          onClick={leave}
          disabled={signingOut}
          className="h-9 shrink-0 rounded-lg border border-ink/20 px-3 text-sm font-medium transition hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo disabled:opacity-60"
        >
          {signingOut ? authText.signingOut : authText.signOut}
        </button>
      </header>
      <p className="mt-3 break-all font-mono text-xs text-ink/60">
        {user.email}
        {profile.status === 'ready' && ` · ${profile.profile.timeZone}`}
      </p>

      <h2 className="mt-10 font-serif text-3xl leading-tight">{logText.title}</h2>
      {profile.status === 'loading' && <p className="mt-6 font-mono text-sm text-ink/60">{authText.profileLoading}</p>}
      {profile.status === 'error' && (
        <p role="alert" className="mt-6 text-base text-red-700">
          {authText.profileFailed}
        </p>
      )}
      {profile.status === 'ready' && <LogView timeZone={profile.profile.timeZone} onLoaded={onLoaded} />}

      <ConnectSteps open={hasEntries === false} />
    </main>
  )
}
