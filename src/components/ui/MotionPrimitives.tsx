import { useEffect, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/utils/cn'

/**
 * Lightweight numeric counter that animates smoothly on first mount or value update
 * while respecting reduced-motion user preferences.
 */
export function AnimatedCounter({
  value,
  suffix = '',
  prefix = '',
  className,
}: {
  value: number
  suffix?: string
  prefix?: string
  className?: string
}) {
  const prefersReducedMotion = useReducedMotion()
  const [displayValue, setDisplayValue] = useState(value)

  useEffect(() => {
    if (prefersReducedMotion) {
      return
    }
    const startVal = 0
    const endVal = value
    if (startVal === endVal) {
      return
    }
    const duration = 420
    let frameId = 0
    const startTime = performance.now()

    const tick = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayValue(Math.round(startVal + (endVal - startVal) * eased))
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick)
      }
    }

    frameId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frameId)
  }, [value, prefersReducedMotion])

  const shown = prefersReducedMotion ? value : displayValue

  return (
    <span className={cn('tabular-nums', className)}>
      {prefix}
      {shown.toLocaleString()}
      {suffix}
    </span>
  )
}

/**
 * Staggered bento card entrance wrapper with crisp hover elevation and realistic depth.
 */
export function BentoCard({
  index = 0,
  className,
  children,
}: {
  index?: number
  className?: string
  children: ReactNode
}) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.24,
        delay: prefersReducedMotion ? 0 : Math.min(index * 0.035, 0.21),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={cn(
        'rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)] shadow-[var(--is-shadow-sm)] transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-[var(--is-border-strong)] hover:shadow-[var(--is-shadow-md)]',
        className,
      )}
    >
      {children}
    </motion.div>
  )
}

/**
 * Subtle fluid route transition wrapper keyed by route pathname so transitions feel crisp
 * without replaying heavy animations.
 */
export function PageTransition({ routeKey, children }: { routeKey: string; children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <motion.div
      key={routeKey}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}
