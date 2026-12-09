import type { HTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

export type BadgeVariant = 'neutral' | 'blue' | 'teal' | 'cyan' | 'success' | 'warning' | 'error'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'border-[var(--is-border)] bg-[var(--is-surface-muted)] text-[var(--is-text-secondary)]',
  blue: 'border-brand-blue/25 bg-brand-blue/10 text-brand-blue dark:border-brand-blue/35 dark:bg-brand-blue/15 dark:text-blue-300',
  teal: 'border-brand-teal/25 bg-brand-teal/10 text-brand-teal dark:border-brand-teal/40 dark:bg-brand-teal/15 dark:text-teal-300',
  cyan: 'border-brand-cyan/30 bg-brand-cyan/10 text-cyan-700 dark:border-brand-cyan/35 dark:bg-brand-cyan/15 dark:text-cyan-300',
  success:
    'border-brand-success/30 bg-brand-success/10 text-green-700 dark:border-brand-success/40 dark:bg-brand-success/15 dark:text-green-300',
  warning:
    'border-brand-warning/35 bg-brand-warning/10 text-amber-700 dark:border-brand-warning/40 dark:bg-brand-warning/15 dark:text-amber-300',
  error:
    'border-brand-error/30 bg-brand-error/10 text-red-700 dark:border-brand-error/40 dark:bg-brand-error/15 dark:text-red-300',
}

/**
 * Compact semantic status or phase badge.
 */
export function Badge({ variant = 'neutral', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight',
        BADGE_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  )
}
