import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-blue text-white shadow-sm hover:bg-blue-700 active:bg-blue-800 dark:bg-brand-blue dark:hover:bg-blue-500',
  secondary:
    'bg-brand-teal text-white shadow-sm hover:bg-teal-700 active:bg-teal-800 dark:bg-brand-teal dark:hover:bg-teal-500',
  outline:
    'border border-[var(--is-border-strong)] bg-[var(--is-surface)] text-[var(--is-text)] hover:bg-[var(--is-surface-muted)]',
  ghost:
    'text-[var(--is-text-secondary)] hover:bg-[var(--is-surface-muted)] hover:text-[var(--is-text)]',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-lg',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
}

/**
 * Accessible action button styled with IntelliShelf design tokens.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
