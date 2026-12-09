import { Layers } from 'lucide-react'
import { cn } from '@/utils/cn'

export interface BrandMarkProps {
  showTagline?: boolean
  className?: string
}

/**
 * Clean geometric brand mark for IntelliShelf.
 */
export function BrandMark({ showTagline = false, className }: BrandMarkProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-teal/30 bg-brand-navy text-brand-cyan shadow-xs dark:border-brand-cyan/35 dark:bg-slate-800"
        aria-hidden="true"
      >
        <Layers className="h-4 w-4" />
      </span>
      <span className="flex flex-col">
        <span className="font-display text-base font-bold tracking-tight text-[var(--is-text)]">
          Intelli<span className="text-brand-teal dark:text-brand-cyan">Shelf</span>
        </span>
        {showTagline ? (
          <span className="text-[11px] font-medium text-[var(--is-text-muted)]">
            Find Smarter. Navigate Faster. Learn Better.
          </span>
        ) : null}
      </span>
    </div>
  )
}
