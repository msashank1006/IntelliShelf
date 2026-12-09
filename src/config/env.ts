export const env = {
  appName: import.meta.env.VITE_APP_NAME || 'IntelliShelf',
  appTagline: import.meta.env.VITE_APP_TAGLINE || 'Find Smarter. Navigate Faster. Learn Better.',
  appEnv: import.meta.env.VITE_APP_ENV || import.meta.env.MODE,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '',
} as const
