import type { ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { useThemeSync } from '@/hooks/useTheme'

/**
 * Composes global providers, motion preferences, and theme synchronization.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  useThemeSync()

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
