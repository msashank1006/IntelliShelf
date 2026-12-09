import { useEffect, type ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { ToastViewport } from '@/components/ui/Toast'
import { useThemeSync } from '@/hooks/useTheme'
import { useAuthStore } from '@/stores/useAuthStore'

/**
 * Composes global providers, auth session initialization, motion preferences, toast viewport, and theme synchronization.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  useThemeSync()
  const initializeAuth = useAuthStore((state) => state.initialize)

  useEffect(() => {
    void initializeAuth()
  }, [initializeAuth])

  return (
    <MotionConfig reducedMotion="user">
      {children}
      <ToastViewport />
    </MotionConfig>
  )
}
