import { supabase } from '../../lib/supabase.ts'
import { WEEKEND, type Weekday } from '../log/activityRules.ts'

export interface Profile {
  timeZone: string
  /** Weekdays the person doesn't usually work (0 = Sunday). */
  daysOff: Weekday[]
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
  const { data, error } = await supabase.from('profiles').select('time_zone, days_off').maybeSingle()
  if (error) throw error
  if (data) return { timeZone: data.time_zone as string, daysOff: (data.days_off as Weekday[] | null) ?? WEEKEND }

  const timeZone = browserTimeZone()
  const { error: insertError } = await supabase.from('profiles').insert({ time_zone: timeZone, source: 'app' })
  // Another tab may have created it at the same moment: that's fine.
  if (insertError && insertError.code !== '23505') throw insertError
  return { timeZone, daysOff: WEEKEND }
}

/** Saves which weekdays are days off. */
export async function saveDaysOff(userId: string, daysOff: Weekday[]): Promise<void> {
  const sorted = [...new Set(daysOff)].sort((a, b) => a - b)
  const { error } = await supabase.from('profiles').update({ days_off: sorted }).eq('user_id', userId)
  if (error) throw error
}
