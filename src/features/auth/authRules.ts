/**
 * A one-time value that ties a Google sign-in to this page, so a stolen Google
 * token can't be replayed. Google gets the SHA-256 hash; Supabase gets the
 * original and checks that the two match.
 */
export function createNonce(bytes = 32): string {
  const values = crypto.getRandomValues(new Uint8Array(bytes))
  return Array.from(values, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** SHA-256 as lowercase hex, the form Supabase expects Google's nonce to be in. */
export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Sign-in parameters Supabase or Google may add to the return address. */
const AUTH_PARAMS = ['code', 'error', 'error_code', 'error_description', 'state']

/**
 * Reads a failed sign-in from the return address (query or #fragment).
 * Returns null when sign-in didn't fail. The person who cancels Google's
 * screen gets null too: going back to the sign-in page is enough.
 */
export function readAuthError(href: string): string | null {
  const url = new URL(href)
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
  const get = (key: string) => url.searchParams.get(key) ?? hash.get(key)
  const error = get('error')
  if (!error || error === 'access_denied') return null
  return get('error_description') ?? error
}

/** The same address without sign-in parameters, so refreshing doesn't repeat them. */
export function withoutAuthParams(href: string): string {
  const url = new URL(href)
  for (const key of AUTH_PARAMS) url.searchParams.delete(key)
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
  const authHash = AUTH_PARAMS.some((key) => hash.has(key)) || hash.has('access_token')
  return `${url.origin}${url.pathname}${url.search}${authHash ? '' : url.hash}`
}

/** The name and picture Google puts in the account's metadata, read defensively. */
export function readProfileMeta(meta: Record<string, unknown> | undefined): { name: string; avatarUrl: string | null } {
  const text = (key: string) => (typeof meta?.[key] === 'string' ? (meta[key] as string).trim() : '')
  const name = text('full_name') || text('name')
  const url = text('avatar_url') || text('picture')
  return { name, avatarUrl: url.startsWith('https://') ? url : null }
}

/** One or two letters for the avatar when there is no picture: from the name, else the email. */
export function initialsFor(name: string, email: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[words.length - 1][0]).toUpperCase()
  if (words.length === 1) return words[0][0].toUpperCase()
  const first = email.trim()[0]
  return first ? first.toUpperCase() : '?'
}
