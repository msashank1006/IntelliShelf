import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import { useToastStore, type ToastTone } from '@/stores/useToastStore'
import { cn } from '@/utils/cn'

const TONE_MAP: Record<ToastTone, { icon: typeof Info; borderClass: string; iconClass: string }> = {
  info: {
    icon: Info,
    borderClass: 'border-brand-blue/30',
    iconClass: 'text-brand-blue dark:text-brand-cyan',
  },
  success: {
    icon: CheckCircle2,
    borderClass: 'border-brand-success/35',
    iconClass: 'text-brand-success',
  },
  warning: {
    icon: TriangleAlert,
    borderClass: 'border-brand-warning/40',
    iconClass: 'text-brand-warning',
  },
  error: {
    icon: AlertCircle,
    borderClass: 'border-brand-error/40',
    iconClass: 'text-brand-error',
  },
}

/**
 * Global floating toast notification viewport.
 */
export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts)
  const dismiss = useToastStore((state) => state.dismiss)

  if (toasts.length === 0) {
    return null
  }

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => {
        const meta = TONE_MAP[toast.tone]
        const Icon = meta.icon
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl border bg-[var(--is-surface)] p-3.5 shadow-[var(--is-shadow-md)]',
              meta.borderClass,
            )}
          >
            <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', meta.iconClass)} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--is-text)]">{toast.title}</p>
              {toast.description ? (
                <p className="mt-0.5 text-xs text-[var(--is-text-muted)]">{toast.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="cursor-pointer rounded-md p-1 text-[var(--is-text-muted)] hover:bg-[var(--is-surface-muted)] hover:text-[var(--is-text)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
