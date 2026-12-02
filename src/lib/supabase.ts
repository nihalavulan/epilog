import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** False when .env.local is missing, so the UI can say so instead of failing quietly. */
export const supabaseConfigured = Boolean(url && publishableKey)

/**
 * Supabase client for sign-in and, later, the user's own data (protected by RLS).
 * PKCE: Google returns a one-time ?code= that this client swaps for a session.
 */
export const supabase = createClient(url || 'http://localhost', publishableKey || 'missing-key', {
  auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})
