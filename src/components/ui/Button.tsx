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
    'bg-[#0B3528] text-[#F5EDDF] shadow-sm hover:bg-[#124B39] active:bg-[#07261C] dark:bg-[#E1B86A] dark:text-[#091C16] dark:hover:bg-[#EACA86]',
  secondary:
    'bg-[#D4A64F] text-[#0B3528] font-semibold shadow-sm hover:bg-[#C3953E] active:bg-[#AE8232] dark:bg-[#1D5440] dark:text-[#F5EDDF] dark:border dark:border-[#E1B86A]/45 dark:hover:bg-[#24664E]',
  outline:
    'border border-[var(--is-border-strong)] bg-[var(--is-surface)] text-[var(--is-text)] hover:border-[#D4A64F] hover:bg-[var(--is-surface-muted)]',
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
