import { supabase } from '../../lib/supabase.ts'
import type { Log } from './logRules.ts'

/**
 * Everything the signed-in person logged between two dates (at most a year),
 * from the same database function the AI uses for recaps. Row level security
 * means it only ever returns their own data.
 */
export async function fetchLog(from: string, to: string): Promise<Log> {
  const { data, error } = await supabase.rpc('read_recap', { p_from: from, p_to: to })
  if (error) throw error
  return data as Log
}

/** The distinct dates with at least one Entry, from `from` to `to` inclusive. */
export async function fetchLoggedDates(from: string, to: string): Promise<Set<string>> {
  const { data, error } = await supabase.from('entries').select('work_date').gte('work_date', from).lte('work_date', to)
  if (error) throw error
  return new Set((data ?? []).map((row) => row.work_date as string))
}
