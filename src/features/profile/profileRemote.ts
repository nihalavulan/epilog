import { supabase } from '../../lib/supabase.ts'

export interface Profile {
  timeZone: string
}

/** The browser's time zone, for example "Asia/Kolkata". Falls back to UTC if unknown. */
export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

/**
 * Reads the signed-in person's profile, creating it on first sign-in with the
 * browser's time zone. The database sets the owner and `source` itself.
 */
export async function ensureProfile(): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').select('time_zone').maybeSingle()
  if (error) throw error
  if (data) return { timeZone: data.time_zone as string }

  const timeZone = browserTimeZone()
  const { error: insertError } = await supabase.from('profiles').insert({ time_zone: timeZone, source: 'app' })
  // Another tab may have created it at the same moment: that's fine.
  if (insertError && insertError.code !== '23505') throw insertError
  return { timeZone }
}
