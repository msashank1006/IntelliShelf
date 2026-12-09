import type { ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { ToastViewport } from '@/components/ui/Toast'
import { useThemeSync } from '@/hooks/useTheme'

/**
 * Composes global providers, motion preferences, toast viewport, and theme synchronization.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  useThemeSync()

  return (
    <MotionConfig reducedMotion="user">
      {children}
      <ToastViewport />
    </MotionConfig>
  )
}
