/**
 * Google's own sign-in button (Google Identity Services). Google shows the sign-in
 * for this site's address, so people never see the Supabase project address.
 * The ID token it returns is checked by Supabase (signInWithIdToken).
 */
const SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

export const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''

export interface GoogleCredentialResponse {
  credential?: string
}

interface GoogleIdApi {
  initialize(config: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    nonce: string
    use_fedcm_for_button?: boolean
    use_fedcm_for_prompt?: boolean
    auto_select?: boolean
    cancel_on_tap_outside?: boolean
  }): void
  renderButton(
    parent: HTMLElement,
    options: { type: 'standard'; theme: 'outline'; size: 'large'; text: 'continue_with'; shape: 'rectangular'; logo_alignment: 'left'; width: number },
  ): void
  disableAutoSelect(): void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdApi } }
  }
}

let loading: Promise<GoogleIdApi> | null = null

/** Loads Google's script once. Rejects if it can't be reached (offline or blocked). */
export function loadGoogleIdentity(): Promise<GoogleIdApi> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id)
  loading ??= new Promise<GoogleIdApi>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error('Google sign-in unavailable')))
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error('Google sign-in could not load'))
    }
    document.head.appendChild(script)
  })
  return loading
}
