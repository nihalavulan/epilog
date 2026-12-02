import { createClient } from '@supabase/supabase-js'
import { dbSchema } from '../config/environment.ts'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** False when .env.local is missing, so the UI can say so instead of failing quietly. */
export const supabaseConfigured = Boolean(url && publishableKey)

/**
 * Supabase client for sign-in and the user's own data (protected by RLS).
 * Data queries go to this environment's schema: `public` on prod, `dev` on dev and local.
 */
export const supabase = createClient(url || 'http://localhost', publishableKey || 'missing-key', {
  auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  db: { schema: dbSchema },
})
