import { BookOpen } from 'lucide-react'
import type { SubjectCategory } from '@/types/library'
import { cn } from '@/utils/cn'

export interface BookCoverProps {
  title: string
  author: string
  subject: SubjectCategory
  callNumber?: string
  accent: string
  secondary: string
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<BookCoverProps['size']>, string> = {
  xs: 'w-11 h-16 rounded-md p-1.5',
  sm: 'w-16 h-24 rounded-lg p-2',
  md: 'w-full aspect-[3/4] rounded-xl p-4',
  lg: 'w-full max-w-[260px] aspect-[3/4] rounded-2xl p-5',
}

/**
 * Deterministic editorial book cover artwork with spine depth and subject metadata.
 */
export function BookCover({
  title,
  author,
  subject,
  callNumber,
  accent,
  secondary,
  size = 'md',
  className,
}: BookCoverProps) {
  const compact = size === 'xs' || size === 'sm'

  return (
    <div
      className={cn(
        'relative flex shrink-0 flex-col justify-between overflow-hidden text-white shadow-md select-none',
        SIZE_CLASSES[size],
        className,
      )}
      style={{
        background: `linear-gradient(145deg, ${accent} 0%, ${secondary} 100%)`,
      }}
      aria-hidden="true"
    >
      {/* Left spine groove */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-black/20" />
      <div className="pointer-events-none absolute inset-y-0 left-2.5 w-px bg-white/25" />

      {/* Subtle geometric accent */}
      <div className="pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full bg-white/10" />

      {compact ? (
        <>
          <div className="relative pl-1.5">
            <BookOpen className="h-3 w-3 text-white/85" />
          </div>
          <div className="relative pl-1.5">
            <p className="line-clamp-2 font-display text-[9px] leading-tight font-bold text-white">
              {title}
            </p>
          </div>
        </>
      ) : (
        <>
          <div className="relative flex items-center justify-between gap-2 pl-2">
            <span className="truncate rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase backdrop-blur-xs">
              {subject}
            </span>
            {callNumber ? (
              <span className="shrink-0 font-mono text-[10px] text-white/85">{callNumber}</span>
            ) : null}
          </div>

          <div className="relative space-y-1.5 pl-2">
            <div className="h-0.5 w-8 rounded-full bg-white/70" />
            <p
              className={cn(
                'line-clamp-3 font-display leading-snug font-bold text-white',
                size === 'lg' ? 'text-xl' : 'text-sm sm:text-base',
              )}
            >
              {title}
            </p>
            <p className="truncate text-xs font-medium text-white/85">{author}</p>
          </div>
        </>
      )}
    </div>
  )
}
