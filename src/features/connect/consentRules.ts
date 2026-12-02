/**
 * Rules for the "Allow access" page, where a person lets their AI app use
 * their Epilog. Supabase Auth's OAuth server sends them here (Site URL +
 * authorization path) with an authorization_id.
 */

/** Must match "Authorization Path" in Supabase → Authentication → OAuth Server. */
export const CONSENT_PATH = '/oauth/consent'

export function isConsentPath(pathname: string): boolean {
  return pathname.replace(/\/+$/, '') === CONSENT_PATH
}

/** The authorization_id from the address, or null if it's missing or malformed. */
export function readAuthorizationId(href: string): string | null {
  const value = new URL(href).searchParams.get('authorization_id')?.trim()
  if (!value || value.length > 200 || !/^[A-Za-z0-9_-]+$/.test(value)) return null
  return value
}

/**
 * Where to send the browser after Allow or Deny: back to the AI app. Supabase
 * builds this from the redirect address the app registered; only web
 * addresses are followed (https, or http on this computer for local testing).
 */
export function safeRedirect(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'https:') return parsed.href
    if (parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname)) return parsed.href
    return null
  } catch {
    return null
  }
}

/** The AI app's web address, shown so people can recognise it (for example claude.ai). */
export function redirectHost(redirectUri: string): string | null {
  try {
    return new URL(redirectUri).host
  } catch {
    return null
  }
}
