import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env, isSupabaseConfigured } from '@/config/env'
import type { Database } from '@/types/database'

const AUTH_STORAGE_KEY = 'intellishelf-auth-token'

declare global {
  var __intellishelfSupabaseClient: SupabaseClient<Database> | undefined
}

/**
 * Returns the strict singleton browser Supabase client when VITE_SUPABASE_URL and
 * VITE_SUPABASE_PUBLISHABLE_KEY are configured; otherwise returns null so the
 * frontend cleanly notifies the user instead of crashing or leaking secrets.
 */
export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (!isSupabaseConfigured()) {
    return null
  }
  if (!globalThis.__intellishelfSupabaseClient) {
    globalThis.__intellishelfSupabaseClient = createClient<Database>(
      env.supabaseUrl,
      env.supabasePublishableKey,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storageKey: AUTH_STORAGE_KEY,
        },
        realtime: {
          params: {
            eventsPerSecond: 10,
          },
        },
      },
    )
  }
  return globalThis.__intellishelfSupabaseClient
}

export { AUTH_STORAGE_KEY }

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
