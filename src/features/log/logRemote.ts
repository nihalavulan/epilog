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

