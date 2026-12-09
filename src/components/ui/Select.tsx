import { useId, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  hint?: string
}

export function Select({ label, hint, id, className, children, ...props }: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label htmlFor={selectId} className="text-sm font-medium text-[var(--is-text)]">
          {label}
        </label>
      ) : null}
      <select
        id={selectId}
        className={cn(
          'h-10 w-full rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] px-3 text-sm text-[var(--is-text)] transition-colors focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-[var(--is-ring)] disabled:opacity-50',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      {hint ? <p className="text-xs text-[var(--is-text-muted)]">{hint}</p> : null}
    </div>
  )
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  hint?: string
}

export function Textarea({ label, hint, id, className, ...props }: TextareaProps) {
  const generatedId = useId()
  const textareaId = id ?? generatedId

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label htmlFor={textareaId} className="text-sm font-medium text-[var(--is-text)]">
          {label}
        </label>
      ) : null}
      <textarea
        id={textareaId}
        className={cn(
          'min-h-24 w-full rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] p-3 text-sm text-[var(--is-text)] placeholder:text-[var(--is-text-muted)] transition-colors focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-[var(--is-ring)]',
          className,
        )}
        {...props}
      />
      {hint ? <p className="text-xs text-[var(--is-text-muted)]">{hint}</p> : null}
    </div>
  )
}
