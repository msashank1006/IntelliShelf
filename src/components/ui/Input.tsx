import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/utils/cn'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  icon?: ReactNode
}

/**
 * Accessible text input with optional label, leading icon, and helper text.
 */
export function Input({ label, hint, icon, id, className, ...props }: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--is-text)]">
          {label}
        </label>
      ) : null}
      <div className="relative flex items-center">
        {icon ? (
          <span
            className="pointer-events-none absolute left-3 text-[var(--is-text-muted)]"
            aria-hidden="true"
          >
            {icon}
          </span>
        ) : null}
        <input
          id={inputId}
          className={cn(
            'h-10 w-full rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] px-3 text-sm text-[var(--is-text)] placeholder:text-[var(--is-text-muted)] transition-colors duration-150 focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-[var(--is-ring)] disabled:cursor-not-allowed disabled:opacity-50',
            Boolean(icon) && 'pl-9',
            className,
          )}
          {...props}
        />
      </div>
      {hint ? <p className="text-xs text-[var(--is-text-muted)]">{hint}</p> : null}
    </div>
  )
}
