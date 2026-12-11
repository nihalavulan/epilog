import { supabase } from '../../lib/supabase.ts'
import type { Deleted, Log } from './logRules.ts'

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

/**
 * Deletes whole Entries and single items, all together or nothing, with the
 * same database function the AI uses. An Entry left with no items goes too.
 */
export async function deleteFromLog(entryIds: string[], itemIds: string[]): Promise<Deleted> {
  const { data, error } = await supabase.rpc('delete_from_log', { p_entry_ids: entryIds, p_item_ids: itemIds })
  if (error) throw error
  return data as Deleted
}
