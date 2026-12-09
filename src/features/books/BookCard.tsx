import { Compass, Eye, Heart, MapPin } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, BookCover, Button } from '@/components/ui'
import { getBookAvailability } from '@/features/books/catalogUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { Book } from '@/types/library'
import { cn } from '@/utils/cn'

export interface BookCardProps {
  book: Book
  view?: 'grid' | 'list'
}

/**
 * Displays book metadata, demonstration availability, shelf location, favorite toggle, and 3D navigation shortcut.
 */
export function BookCard({ book, view = 'grid' }: BookCardProps) {
  const navigate = useNavigate()
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const favorites = useLibraryStore((state) => state.favorites)
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const pushToast = useToastStore((state) => state.push)

  const availability = getBookAvailability(book.id, copies, layout)
  const isFavorite = favorites.includes(book.id)
  const floor = availability.primaryRack
    ? layout.floors.find((f) => f.id === availability.primaryRack?.floorId)
    : null

  const handleToggleFavorite = () => {
    toggleFavorite(book.id)
    pushToast({
      title: isFavorite ? 'Removed from favorites' : 'Added to favorites',
      description: book.title,
      tone: isFavorite ? 'info' : 'success',
    })
  }

  const handleNavigate = () => {
    if (!availability.primaryRack) return
    setNavigationTarget(book.id, availability.primaryCopy?.id ?? null)
    navigate(
      `/navigate?bookId=${book.id}${availability.primaryCopy ? `&copyId=${availability.primaryCopy.id}` : ''}`,
    )
  }

  if (view === 'list') {
    return (
      <article className="flex flex-col gap-4 rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)] p-4 shadow-[var(--is-shadow-sm)] transition-all hover:border-[var(--is-border-strong)] hover:shadow-[var(--is-shadow-md)] sm:flex-row sm:items-center">
        <Link to={`/books/${book.id}`} className="shrink-0">
          <BookCover
            title={book.title}
            author={book.author}
            subject={book.subject}
            callNumber={book.callNumber}
            coverUrl={book.coverUrl}
            motif={book.coverMotif}
            accent={book.coverAccent}
            secondary={book.coverSecondary}
            size="sm"
          />
        </Link>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="blue">{book.subject}</Badge>
            <Badge variant="neutral">{book.difficulty}</Badge>
            <Badge variant={availability.availableCopies > 0 ? 'success' : 'warning'}>
              {availability.availableCopies > 0
                ? `${availability.availableCopies} available (Demo)`
                : '0 available (Demo)'}
            </Badge>
          </div>
          <Link to={`/books/${book.id}`} className="block">
            <h3 className="truncate font-display text-base font-semibold text-[var(--is-text)] hover:text-brand-blue dark:hover:text-brand-cyan">
              {book.title}
            </h3>
          </Link>
          <p className="text-sm text-[var(--is-text-muted)]">{book.author}</p>
          <p className="flex items-center gap-1.5 text-xs text-[var(--is-text-secondary)]">
            <MapPin className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
            {availability.primaryRack && availability.primaryCopy ? (
              <span>
                {floor?.shortName ?? availability.primaryRack.floorId} · Rack{' '}
                {availability.primaryRack.code} · Shelf {availability.primaryCopy.shelfNumber}
              </span>
            ) : (
              <span>Location pending shelf assignment</span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleFavorite}
            aria-label={
              isFavorite ? `Remove ${book.title} from favorites` : `Save ${book.title} to favorites`
            }
          >
            <Heart
              className={cn(
                'h-4 w-4',
                isFavorite ? 'fill-brand-error text-brand-error' : 'text-[var(--is-text-muted)]',
              )}
              aria-hidden="true"
            />
          </Button>
          <Link to={`/books/${book.id}`}>
            <Button variant="outline" size="sm">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Details</span>
            </Button>
          </Link>
          {availability.primaryRack ? (
            <Button variant="secondary" size="sm" onClick={handleNavigate}>
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Navigate</span>
            </Button>
          ) : null}
        </div>
      </article>
    )
  }

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)] p-4 shadow-[var(--is-shadow-sm)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--is-border-strong)] hover:shadow-[var(--is-shadow-md)]">
      <div>
        <div className="relative mb-4">
          <Link to={`/books/${book.id}`} className="block">
            <BookCover
              title={book.title}
              author={book.author}
              subject={book.subject}
              callNumber={book.callNumber}
              coverUrl={book.coverUrl}
              motif={book.coverMotif}
              accent={book.coverAccent}
              secondary={book.coverSecondary}
              size="md"
              className="transition-transform duration-200 group-hover:scale-[1.015]"
            />
          </Link>
          <button
            type="button"
            onClick={handleToggleFavorite}
            aria-label={
              isFavorite ? `Remove ${book.title} from favorites` : `Save ${book.title} to favorites`
            }
            className="absolute top-2.5 right-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-950/65 text-white backdrop-blur-xs transition-colors hover:bg-slate-950/85"
          >
            <Heart
              className={cn('h-4 w-4', isFavorite ? 'fill-red-400 text-red-400' : 'text-white')}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <Badge variant={availability.availableCopies > 0 ? 'success' : 'warning'}>
            {availability.availableCopies > 0
              ? `${availability.availableCopies} available`
              : 'Unavailable'}
          </Badge>
          <Badge variant="neutral">{book.difficulty}</Badge>
        </div>

        <Link to={`/books/${book.id}`} className="block">
          <h3 className="line-clamp-2 font-display text-sm font-semibold text-[var(--is-text)] group-hover:text-brand-blue dark:group-hover:text-brand-cyan">
            {book.title}
          </h3>
        </Link>
        <p className="mt-1 truncate text-xs text-[var(--is-text-muted)]">{book.author}</p>
        <p className="mt-0.5 text-[11px] font-medium text-brand-blue dark:text-brand-cyan">
          {book.subject}
        </p>
      </div>

      <div className="mt-4 space-y-3 border-t border-[var(--is-border)] pt-3">
        <p className="flex items-center gap-1.5 text-xs text-[var(--is-text-secondary)]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-teal" aria-hidden="true" />
          {availability.primaryRack && availability.primaryCopy ? (
            <span className="truncate">
              {floor?.shortName ?? availability.primaryRack.floorId} · Rack{' '}
              {availability.primaryRack.code} · Shelf {availability.primaryCopy.shelfNumber}
            </span>
          ) : (
            <span>Unassigned location</span>
          )}
        </p>

        <div className="grid grid-cols-2 gap-2">
          <Link to={`/books/${book.id}`}>
            <Button variant="outline" size="sm" className="w-full">
              View Details
            </Button>
          </Link>
          {availability.primaryRack ? (
            <Button variant="secondary" size="sm" className="w-full" onClick={handleNavigate}>
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Navigate</span>
            </Button>
          ) : (
            <Link to={`/books/${book.id}`}>
              <Button variant="ghost" size="sm" className="w-full">
                Reserve
              </Button>
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}
