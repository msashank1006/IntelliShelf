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
    'bg-[#182B49] text-[#F0EDE5] shadow-sm hover:bg-[#213B63] active:bg-[#13223B] dark:bg-[#14B8A6] dark:text-[#0B1424] dark:hover:bg-[#2DD4BF]',
  secondary:
    'bg-[#0F766E] text-white shadow-sm hover:bg-[#0D9488] active:bg-[#115E59] dark:bg-[#14B8A6]/20 dark:text-[#2DD4BF] dark:border dark:border-[#14B8A6]/40 dark:hover:bg-[#14B8A6]/30',
  outline:
    'border border-[var(--is-border-strong)] bg-[var(--is-surface)] text-[var(--is-text)] hover:border-[#14B8A6]/50 hover:bg-[var(--is-surface-muted)]',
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
