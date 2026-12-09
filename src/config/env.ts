const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const supabasePublishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim()

export const env = {
  appName: import.meta.env.VITE_APP_NAME || 'IntelliShelf',
  appTagline: import.meta.env.VITE_APP_TAGLINE || 'Find Smarter. Navigate Faster. Learn Better.',
  appEnv: import.meta.env.VITE_APP_ENV || import.meta.env.MODE,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '',
  supabaseUrl,
  supabasePublishableKey,
  enableLocalDemoMode: import.meta.env.VITE_ENABLE_LOCAL_DEMO_MODE !== 'false',
} as const

export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabasePublishableKey)
}
