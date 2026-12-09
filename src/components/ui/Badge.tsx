import type { HTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

export type BadgeVariant = 'neutral' | 'blue' | 'teal' | 'cyan' | 'success' | 'warning' | 'error'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'border-[var(--is-border)] bg-[var(--is-surface-muted)] text-[var(--is-text-secondary)]',
  blue: 'border-[#182B49]/20 bg-[#182B49]/8 text-[#182B49] dark:border-[#2DD4BF]/30 dark:bg-[#182B49]/60 dark:text-[#F0EDE5]',
  teal: 'border-[#14B8A6]/35 bg-[#14B8A6]/12 text-[#0F766E] dark:border-[#2DD4BF]/35 dark:bg-[#14B8A6]/15 dark:text-[#2DD4BF]',
  cyan: 'border-[#14B8A6]/30 bg-[#14B8A6]/10 text-[#0F766E] dark:border-[#2DD4BF]/35 dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]',
  success:
    'border-brand-success/30 bg-brand-success/10 text-green-800 dark:border-brand-success/40 dark:bg-brand-success/15 dark:text-green-300',
  warning:
    'border-brand-warning/35 bg-brand-warning/10 text-amber-800 dark:border-brand-warning/40 dark:bg-brand-warning/15 dark:text-amber-300',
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
