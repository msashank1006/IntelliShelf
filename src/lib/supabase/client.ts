import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env, isSupabaseConfigured } from '@/config/env'
import type { Database } from '@/types/database'

let cachedClient: SupabaseClient<Database> | null = null

/**
 * Returns the typed browser Supabase client when VITE_SUPABASE_URL and
 * VITE_SUPABASE_PUBLISHABLE_KEY are configured; otherwise returns null so the
 * frontend cleanly notifies the user instead of crashing or leaking secrets.
 */
export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (!isSupabaseConfigured()) {
    return null
  }
  if (!cachedClient) {
    cachedClient = createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'intellishelf-auth-token',
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  }
  return cachedClient
}

/**
 * Strict getter for service modules executing authenticated database operations.
 */
export function requireSupabaseClient(): SupabaseClient<Database> {
  const client = getSupabaseClient()
  if (!client) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local.',
    )
  }
  return client
}
