import { useEffect, useRef, type ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { ToastViewport } from '@/components/ui/Toast'
import { isSupabaseConfigured } from '@/config/env'
import { useThemeSync } from '@/hooks/useTheme'
import { subscribeToLibraryRealtime } from '@/services/supabase/realtimeSync'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'

/**
 * Composes global providers, auth initialization, live Supabase hydration + Realtime sync,
 * motion preferences, toast viewport, and theme synchronization.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  useThemeSync()
  const initializeAuth = useAuthStore((state) => state.initialize)
  const authUserId = useAuthStore((state) => state.user?.id)
  const authRole = useAuthStore((state) => state.role)
  const syncFromSupabase = useLibraryStore((state) => state.syncFromSupabase)
  const clearUserSessionData = useLibraryStore((state) => state.clearUserSessionData)
  const prevAuthUserIdRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    void initializeAuth()
  }, [initializeAuth])

  useEffect(() => {
    if (!isSupabaseConfigured()) return
    // Clear cached user records immediately on logout or account switch
    if (prevAuthUserIdRef.current && prevAuthUserIdRef.current !== authUserId) {
      clearUserSessionData()
    }
    prevAuthUserIdRef.current = authUserId

    void syncFromSupabase()
    const unsubscribe = subscribeToLibraryRealtime({
      onInventoryChange: () => void syncFromSupabase(),
      onCirculationChange: () => void syncFromSupabase(),
      onNotificationChange: () => void syncFromSupabase(),
      onLayoutChange: () => void syncFromSupabase(),
    })
    return unsubscribe
  }, [authUserId, authRole, syncFromSupabase, clearUserSessionData])

  return (
    <MotionConfig reducedMotion="user">
      {children}
      <ToastViewport />
    </MotionConfig>
  )
}
