import { useState } from 'react'
import { BookOpen } from 'lucide-react'
import type { CoverMotif, SubjectCategory } from '@/types/library'
import { cn } from '@/utils/cn'

export interface BookCoverProps {
  title: string
  author: string
  subject: SubjectCategory
  callNumber?: string
  coverUrl?: string
  motif?: CoverMotif
  accent: string
  secondary: string
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<BookCoverProps['size']>, string> = {
  xs: 'w-11 h-16 rounded-md',
  sm: 'w-16 h-24 rounded-lg',
  md: 'w-full aspect-[3/4] rounded-xl',
  lg: 'w-full max-w-[260px] aspect-[3/4] rounded-2xl',
}

const FALLBACK_PADDING_CLASSES: Record<NonNullable<BookCoverProps['size']>, string> = {
  xs: 'p-1.5',
  sm: 'p-2',
  md: 'p-4',
  lg: 'p-5',
}

function getMotifByTitle(title: string, explicit?: CoverMotif): CoverMotif {
  if (explicit) return explicit
  const motifs: CoverMotif[] = [
    'swiss-grid',
    'arch-frame',
    'diagonal-band',
    'split-monolith',
    'orbital-rings',
    'editorial-stripe',
  ]
  return motifs[title.length % motifs.length]
}

/**
 * Renders verified external cover artwork when provided, falling back gracefully to
 * subject-varied editorial covers with distinct motifs, spine depth, and high-contrast typography.
 */
export function BookCover({
  title,
  author,
  subject,
  callNumber,
  coverUrl,
  motif,
  accent,
  secondary,
  size = 'md',
  className,
}: BookCoverProps) {
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null)
  const imageFailed = Boolean(coverUrl && failedCoverUrl === coverUrl)
  const compact = size === 'xs' || size === 'sm'
  const activeMotif = getMotifByTitle(title, motif)

  if (coverUrl && !imageFailed) {
    return (
      <div
        className={cn(
          'relative shrink-0 overflow-hidden bg-[#EDE3D1] shadow-md ring-1 ring-black/10 select-none dark:bg-[#102A21] dark:ring-white/15',
          SIZE_CLASSES[size],
          className,
        )}
      >
        <img
          key={coverUrl}
          src={coverUrl}
          alt={`${title} book cover`}
          loading="lazy"
          decoding="async"
          onError={() => setFailedCoverUrl(coverUrl)}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-black/25" />
      </div>
    )
  }

  return (
    <div
      className={cn(
        'relative flex shrink-0 flex-col justify-between overflow-hidden text-white shadow-[0_10px_24px_-8px_rgba(15,23,42,0.45)] select-none',
        SIZE_CLASSES[size],
        FALLBACK_PADDING_CLASSES[size],
        className,
      )}
      style={{
        backgroundColor: accent,
        backgroundImage:
          activeMotif === 'split-monolith'
            ? `linear-gradient(180deg, ${accent} 0%, ${accent} 58%, ${secondary} 58%, ${secondary} 100%)`
            : `linear-gradient(148deg, ${accent} 0%, ${secondary} 100%)`,
      }}
      aria-hidden="true"
    >
      {/* Book Spine & Binding Highlight */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-black/25" />
      <div className="pointer-events-none absolute inset-y-0 left-2.5 w-px bg-white/30" />

      {/* Subject-Varied Editorial Artwork Motifs */}
      {activeMotif === 'swiss-grid' ? (
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.85) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
      ) : null}

      {activeMotif === 'arch-frame' ? (
        <div className="pointer-events-none absolute right-3 bottom-3 left-5 top-8 rounded-t-full border border-white/25 bg-white/5" />
      ) : null}

      {activeMotif === 'diagonal-band' ? (
        <div className="pointer-events-none absolute -top-10 -right-12 h-44 w-44 rotate-12 rounded-3xl bg-white/14" />
      ) : null}

      {activeMotif === 'orbital-rings' ? (
        <>
          <div className="pointer-events-none absolute -top-8 -right-8 h-32 w-32 rounded-full border border-white/25" />
          <div className="pointer-events-none absolute -top-3 -right-3 h-20 w-20 rounded-full bg-white/10" />
        </>
      ) : null}

      {activeMotif === 'editorial-stripe' ? (
        <div className="pointer-events-none absolute inset-y-0 right-3 w-3 bg-white/15" />
      ) : null}

      {compact ? (
        <>
          <div className="relative pl-1.5">
            <BookOpen className="h-3 w-3 text-white/90" />
          </div>
          <div className="relative pl-1.5">
            <p className="line-clamp-2 font-display text-[9px] leading-tight font-bold text-white drop-shadow-xs">
              {title}
            </p>
          </div>
        </>
      ) : (
        <>
          <div className="relative flex items-center justify-between gap-2 pl-2">
            <span className="truncate rounded-md bg-black/30 px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase backdrop-blur-xs">
              {subject}
            </span>
            {callNumber ? (
              <span className="shrink-0 font-mono text-[9px] font-medium text-white/85">
                {callNumber}
              </span>
            ) : null}
          </div>

          <div className="relative space-y-1.5 pl-2">
            <div className="h-0.5 w-9 rounded-full bg-white/85" />
            <p
              className={cn(
                'line-clamp-3 font-display leading-snug font-extrabold text-white drop-shadow-xs',
                size === 'lg' ? 'text-xl' : 'text-sm sm:text-[15px]',
              )}
            >
              {title}
            </p>
            <p className="truncate text-[11px] font-medium text-white/90">{author}</p>
          </div>
        </>
      )}
    </div>
  )
}
