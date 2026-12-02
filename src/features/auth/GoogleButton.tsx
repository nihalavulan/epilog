import { useEffect, useRef, useState } from 'react'
import { authText } from '../../config/labels.ts'
import { googleClientId, loadGoogleIdentity } from '../../lib/googleIdentity.ts'
import { createNonce, sha256Hex } from './authRules.ts'
import { useAuth } from './authContext.ts'

/** Google's own "Continue with Google" button, drawn by Google inside this element. */
export function GoogleButton({ onDark = false }: { onDark?: boolean }) {
  const { signInWithGoogleToken, reportError } = useAuth()
  const holder = useRef<HTMLDivElement>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!googleClientId) {
      reportError(authText.configMissing)
      return
    }
    let active = true
    const nonce = createNonce()
    Promise.all([loadGoogleIdentity(), sha256Hex(nonce)])
      .then(([google, hashedNonce]) => {
        if (!active || !holder.current) return
        google.initialize({
          client_id: googleClientId,
          nonce: hashedNonce,
          use_fedcm_for_button: true,
          use_fedcm_for_prompt: true,
          auto_select: false,
          callback: ({ credential }) => {
            if (credential) void signInWithGoogleToken(credential, nonce)
            else reportError(authText.googleFailed)
          },
        })
        google.renderButton(holder.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          // Fit the column on phones. Google allows 200–400 px and adds a 10 px margin each side.
          width: Math.min(400, Math.max(200, holder.current.clientWidth - 20)),
        })
        setLoaded(true)
      })
      .catch(() => active && reportError(authText.googleUnavailable))
    return () => {
      active = false
    }
  }, [signInWithGoogleToken, reportError])

  return (
    <div className="min-h-11">
      <div ref={holder} />
      {!loaded && <p className={onDark ? 'text-sm text-white/70' : 'text-sm text-ink/60'}>{authText.googleLoading}</p>}
    </div>
  )
}
