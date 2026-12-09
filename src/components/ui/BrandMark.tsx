import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/utils/cn'

export interface BrandMarkProps {
  variant?: 'full' | 'compact'
  tone?: 'auto' | 'dark' | 'light'
  showTagline?: boolean
  className?: string
}

/**
 * Renders the provisional IntelliShelf full or compact brand asset from public/brand.
 */
export function BrandMark({
  variant = 'full',
  tone = 'auto',
  showTagline = false,
  className,
}: BrandMarkProps) {
  const { resolvedTheme } = useTheme()
  const effectiveTheme = tone === 'auto' ? resolvedTheme : tone

  const src =
    variant === 'compact'
      ? '/brand/logo-compact.svg'
      : effectiveTheme === 'dark'
        ? '/brand/logo-dark.svg'
        : '/brand/logo-light.svg'

  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <img
        src={src}
        alt="IntelliShelf"
        className={cn('w-auto select-none', variant === 'compact' ? 'h-9' : 'h-8 sm:h-9')}
      />
      {showTagline ? (
        <span className="hidden text-[11px] font-medium text-[var(--is-text-muted)] sm:inline">
          Find Smarter. Navigate Faster. Learn Better.
        </span>
      ) : null}
    </div>
  )
}
