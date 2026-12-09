import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from '@/hooks/useTheme'
import type { ThemePreference } from '@/types/theme'
import { cn } from '@/utils/cn'

const THEME_OPTIONS: Array<{
  value: ThemePreference
  label: string
  icon: typeof Sun
}> = [
  { value: 'light', label: 'Light theme', icon: Sun },
  { value: 'dark', label: 'Dark theme', icon: Moon },
  { value: 'system', label: 'System theme', icon: Monitor },
]

/**
 * Accessible segmented theme selector supporting light, dark, and system preferences.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()

  return (
    <div
      role="group"
      aria-label="Theme selection"
      className={cn(
        'inline-flex items-center rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-1',
        className,
      )}
    >
      {THEME_OPTIONS.map((option) => {
        const Icon = option.icon
        const isActive = theme === option.value
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => setTheme(option.value)}
            aria-label={option.label}
            aria-pressed={isActive}
            title={option.label}
            className={cn(
              'inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-all duration-150',
              isActive
                ? 'bg-[var(--is-surface)] text-[var(--is-text)] shadow-xs'
                : 'text-[var(--is-text-muted)] hover:text-[var(--is-text)]',
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}
