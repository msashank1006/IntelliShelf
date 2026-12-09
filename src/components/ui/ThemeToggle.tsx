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
export function ThemeToggle({
  className,
  tone = 'auto',
}: {
  className?: string
  tone?: 'auto' | 'emerald'
}) {
  const { theme, setTheme } = useTheme()
  const isEmerald = tone === 'emerald'

  return (
    <div
      role="group"
      aria-label="Theme selection"
      className={cn(
        'inline-flex items-center rounded-xl border p-1',
        isEmerald
          ? 'border-[#285A48] bg-white/10'
          : 'border-[var(--is-border)] bg-[var(--is-surface-muted)]',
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
                ? isEmerald
                  ? 'bg-[#D4A64F] text-[#0B3528] shadow-xs'
                  : 'bg-[var(--is-surface)] text-[var(--is-text)] shadow-xs'
                : isEmerald
                  ? 'text-[#D4DFD5] hover:text-[#F5EDDF]'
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
