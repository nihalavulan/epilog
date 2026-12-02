import { useEffect, useState } from 'react'
import { connectText } from '../../config/labels.ts'
import { Wordmark } from '../../components/Wordmark.tsx'
import { supabase } from '../../lib/supabase.ts'
import { GoogleButton } from '../auth/GoogleButton.tsx'
import { useAuth, type SignedInUser } from '../auth/authContext.ts'
import { ensureProfile } from '../profile/profileRemote.ts'
import { readAuthorizationId, redirectHost, safeRedirect } from './consentRules.ts'

type Request =
  | { status: 'loading' }
  | { status: 'ready'; clientName: string; appHost: string | null }
  | { status: 'leaving' }
  | { status: 'error'; message: string }

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <Wordmark className="h-10 w-auto self-start" />
      {children}
    </main>
  )
}

function leaveTo(url: string): boolean {
  const target = safeRedirect(url)
  if (!target) return false
  window.location.assign(target)
  return true
}

/** "Allow access": the signed-in person lets an AI app read and add to their Epilog. */
function Decide({ user, authorizationId }: { user: SignedInUser; authorizationId: string }) {
  const { signOut } = useAuth()
  const [request, setRequest] = useState<Request>({ status: 'loading' })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    // The profile holds the time zone that decides each Entry's date, so make
    // sure it exists before an AI starts logging.
    Promise.all([supabase.auth.oauth.getAuthorizationDetails(authorizationId), ensureProfile().catch(() => null)])
      .then(([{ data, error }]) => {
        if (!active) return
        if (error || !data) {
          console.warn('Could not read the access request:', error?.message)
          setRequest({ status: 'error', message: connectText.requestFailed })
        } else if (!('authorization_id' in data)) {
          // Already allowed before: go straight back to the AI app.
          setRequest({ status: 'leaving' })
          if (!leaveTo(data.redirect_url)) setRequest({ status: 'error', message: connectText.badReturn })
        } else {
          setRequest({
            status: 'ready',
            clientName: data.client.name?.trim() || connectText.unnamedApp,
            appHost: redirectHost(data.redirect_uri),
          })
        }
      })
      .catch(() => active && setRequest({ status: 'error', message: connectText.requestFailed }))
    return () => {
      active = false
    }
  }, [authorizationId, user.id])

  async function decide(allow: boolean) {
    setBusy(true)
    const oauth = supabase.auth.oauth
    const { data, error } = allow
      ? await oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
      : await oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true })
    if (error || !data) {
      console.warn('Could not save the decision:', error?.message)
      setRequest({ status: 'error', message: connectText.decisionFailed })
      setBusy(false)
      return
    }
    setRequest({ status: 'leaving' })
    if (!leaveTo(data.redirect_url)) setRequest({ status: 'error', message: connectText.badReturn })
  }

  if (request.status === 'loading' || request.status === 'leaving') {
    return (
      <p className="mt-10 font-mono text-sm text-ink/60">
        {request.status === 'loading' ? connectText.loading : connectText.returning}
      </p>
    )
  }
  if (request.status === 'error') {
    return (
      <p role="alert" className="mt-10 text-base text-red-700">
        {request.message}
      </p>
    )
  }

  return (
    <>
      <h1 className="mt-10 font-serif text-3xl leading-tight">{connectText.title(request.clientName)}</h1>
      {request.appHost && <p className="mt-2 font-mono text-xs text-ink/60">{connectText.from(request.appHost)}</p>}
      <p className="mt-6 text-base leading-relaxed text-ink/75">{connectText.canDo}</p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-base leading-relaxed text-ink/75">
        {connectText.abilities.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="mt-4 text-sm leading-relaxed text-ink/60">{connectText.cannotDo}</p>

      <p className="mt-8 font-mono text-xs uppercase tracking-wide text-ink/60">{connectText.account}</p>
      <p className="mt-1 break-all font-mono text-base">{user.email}</p>

      <div className="mt-8 flex gap-3">
        <button
          type="button"
          onClick={() => void decide(true)}
          disabled={busy}
          className="h-11 rounded-lg bg-indigo px-5 font-medium text-paper transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo disabled:opacity-60"
        >
          {connectText.allow}
        </button>
        <button
          type="button"
          onClick={() => void decide(false)}
          disabled={busy}
          className="h-11 rounded-lg border border-ink/20 px-5 font-medium transition hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo disabled:opacity-60"
        >
          {connectText.deny}
        </button>
      </div>
      <button
        type="button"
        onClick={() => void signOut()}
        disabled={busy}
        className="mt-6 self-start text-sm text-ink/60 underline underline-offset-2 hover:text-ink"
      >
        {connectText.notYou}
      </button>
    </>
  )
}

export function ConsentScreen() {
  const { user, error } = useAuth()
  const authorizationId = readAuthorizationId(window.location.href)

  if (!authorizationId) {
    return (
      <Shell>
        <p role="alert" className="mt-10 text-base text-red-700">
          {connectText.missingRequest}
        </p>
      </Shell>
    )
  }

  if (!user) {
    return (
      <Shell>
        <h1 className="mt-10 font-serif text-3xl leading-tight">{connectText.signInTitle}</h1>
        <p className="mt-4 text-base leading-relaxed text-ink/75">{connectText.signInBody}</p>
        <div className="mt-10">
          <GoogleButton />
        </div>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error}
          </p>
        )}
      </Shell>
    )
  }

  return (
    <Shell>
      <Decide user={user} authorizationId={authorizationId} />
    </Shell>
  )
}
