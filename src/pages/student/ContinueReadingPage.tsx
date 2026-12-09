import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  Library,
  MapPin,
  Minus,
  Plus,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { DashboardSubNav } from '@/components/layout'
import { Badge, BookCover, Button } from '@/components/ui'
import { getBookAvailability } from '@/features/books/catalogUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { Book, BorrowingTransaction } from '@/types/library'
import { cn } from '@/utils/cn'

interface ReadingQueueItem {
  book: Book
  progress: number
  sourceLabel: string
  borrowedTransaction?: BorrowingTransaction
}

/**
 * Dashboard Subpage — Editorial Continue Reading experience (/student/dashboard/reading).
 * Warm ivory/cream showcase with serif display headings, scaled selected cover carousel,
 * physical copy progress tracking, and direct 3D shelf navigation.
 */
export function ContinueReadingPage() {
  const navigate = useNavigate()
  const trackRef = useRef<HTMLDivElement | null>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])

  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const transactions = useLibraryStore((state) => state.transactions)
  const readingLists = useLibraryStore((state) => state.readingLists)
  const readingProgressByBookId = useLibraryStore((state) => state.readingProgressByBookId)
  const favorites = useLibraryStore((state) => state.favorites)
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite)
  const updateReadingProgress = useLibraryStore((state) => state.updateReadingProgress)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const pushToast = useToastStore((state) => state.push)

  const queueItems = useMemo<ReadingQueueItem[]>(() => {
    const items: ReadingQueueItem[] = []
    const seenBookIds = new Set<string>()

    // 1. Currently borrowed / overdue copies first
    const activeTxns = transactions.filter(
      (t) => t.studentId === activeStudentId && t.status !== 'returned',
    )
    for (const txn of activeTxns) {
      const book = books.find((b) => b.id === txn.bookId)
      if (!book || seenBookIds.has(book.id)) continue
      seenBookIds.add(book.id)
      items.push({
        book,
        progress: readingProgressByBookId[book.id] ?? txn.readingProgress,
        sourceLabel: txn.status === 'overdue' ? 'Overdue Physical Loan' : 'Currently Borrowed',
        borrowedTransaction: txn,
      })
    }

    // 2. Saved reading-list books
    const studentLists = readingLists.filter((list) => list.studentId === activeStudentId)
    for (const list of studentLists) {
      for (const bookId of list.bookIds) {
        if (seenBookIds.has(bookId)) continue
        const book = books.find((b) => b.id === bookId)
        if (!book) continue
        seenBookIds.add(book.id)
        items.push({
          book,
          progress: readingProgressByBookId[book.id] ?? 0,
          sourceLabel: `Reading List · ${list.name}`,
        })
      }
    }

    return items
  }, [activeStudentId, books, readingLists, readingProgressByBookId, transactions])

  const [selectedIndex, setSelectedIndex] = useState(0)
  const safeIndex = queueItems.length > 0 ? Math.min(selectedIndex, queueItems.length - 1) : 0
  const selectedItem = queueItems[safeIndex] ?? null

  const selectBookAt = (index: number) => {
    if (queueItems.length === 0) return
    const clamped = Math.max(0, Math.min(queueItems.length - 1, index))
    setSelectedIndex(clamped)
    const track = trackRef.current
    const el = itemRefs.current[clamped]
    if (track && el) {
      const targetLeft = el.offsetLeft - (track.clientWidth - el.clientWidth) / 2
      track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' })
    }
  }

  const handleCarouselKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      selectBookAt(safeIndex + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      selectBookAt(safeIndex - 1)
    }
  }

  const applyProgress = (book: Book, nextProgress: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextProgress)))
    updateReadingProgress(book.id, clamped)
    pushToast({
      title: clamped === 100 ? 'Marked as completed' : 'Reading progress updated',
      description: `${book.title} — ${clamped}% complete`,
      tone: 'success',
    })
  }

  const selectedAvailability = selectedItem
    ? getBookAvailability(selectedItem.book.id, copies, layout)
    : null
  const isFavorited = selectedItem ? favorites.includes(selectedItem.book.id) : false

  return (
    <div className="space-y-6">
      <DashboardSubNav />

      {/* Warm Editorial Canvas */}
      <section
        aria-label="Editorial Continue Reading showcase"
        className="relative overflow-x-clip rounded-3xl border border-[#EAE0CF] bg-[#FAF6EE] p-5 text-[#1E1B18] shadow-sm sm:p-7 lg:p-8 dark:border-slate-800 dark:bg-[#0D1526] dark:text-slate-100"
      >
        {/* Subtle Warm Editorial Decorative Wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full opacity-35 blur-3xl dark:opacity-20"
          style={{
            backgroundColor: selectedItem ? selectedItem.book.coverAccent : '#E07A5F',
          }}
        />

        <div className="relative space-y-5">
          {/* Editorial Heading Header */}
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7DCC9] pb-4 dark:border-slate-800">
            <div className="max-w-2xl space-y-2">
              <p className="text-[11px] font-bold tracking-[0.18em] text-[#C25943] uppercase dark:text-rose-400">
                Continue Reading · Physical Study Queue
              </p>
              <h1 className="font-editorial text-3xl leading-tight font-bold tracking-tight text-[#1A1613] sm:text-4xl lg:text-[42px] dark:text-white">
                Your next chapter awaits.
              </h1>
              <p className="text-sm leading-relaxed text-[#5F564D] dark:text-slate-300">
                Track progress across your borrowed library copies and curated reading lists. Select
                any title to update milestones or locate its physical shelf.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link to="/student/library?tab=lists">
                <Button variant="outline" size="sm">
                  <Library className="h-4 w-4" aria-hidden="true" />
                  <span>Manage Reading Lists</span>
                </Button>
              </Link>
              <Link to="/explore">
                <Button variant="primary" size="sm">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Add Books</span>
                </Button>
              </Link>
            </div>
          </div>

          {queueItems.length === 0 || !selectedItem ? (
            <div className="rounded-2xl border border-dashed border-[#D9CCB7] bg-white/70 p-10 text-center dark:border-slate-700 dark:bg-slate-900/50">
              <BookMarked className="mx-auto h-10 w-10 text-[#C25943]" aria-hidden="true" />
              <h2 className="mt-3 font-editorial text-2xl font-bold text-[#1A1613] dark:text-white">
                Your reading queue is waiting
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#5F564D] dark:text-slate-300">
                Save titles to a reading list or borrow physical copies to track chapters right
                here.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <Link to="/explore">
                  <Button variant="primary">Explore Catalog</Button>
                </Link>
                <Link to="/student/library?tab=lists">
                  <Button variant="outline">Open My Library</Button>
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Interactive Featured Book Carousel */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold tracking-wider text-[#C25943] dark:text-rose-400">
                      {String(safeIndex + 1).padStart(2, '0')} /{' '}
                      {String(queueItems.length).padStart(2, '0')}
                    </span>
                    <span className="text-xs font-medium text-[#6C6257] dark:text-slate-400">
                      {selectedItem.sourceLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div
                      className="hidden items-center gap-1.5 sm:flex"
                      role="tablist"
                      aria-label="Reading queue book selector"
                    >
                      {queueItems.map((entry, idx) => (
                        <button
                          key={entry.book.id}
                          type="button"
                          role="tab"
                          aria-selected={idx === safeIndex}
                          aria-label={`Select ${entry.book.title}`}
                          onClick={() => selectBookAt(idx)}
                          className={cn(
                            'h-2 cursor-pointer rounded-full transition-all',
                            idx === safeIndex
                              ? 'w-6 bg-[#C25943] dark:bg-rose-400'
                              : 'w-2 bg-[#D7CBB7] hover:bg-[#B8A990] dark:bg-slate-700',
                          )}
                        />
                      ))}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      aria-label="Previous book in reading queue"
                      disabled={safeIndex === 0}
                      onClick={() => selectBookAt(safeIndex - 1)}
                      className="h-9 w-9 rounded-full p-0"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label="Next book in reading queue"
                      disabled={safeIndex === queueItems.length - 1}
                      onClick={() => selectBookAt(safeIndex + 1)}
                      className="h-9 w-9 rounded-full p-0"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {/* Horizontal Carousel Strip — Selected cover enlarged, surrounding visible */}
                <div
                  ref={trackRef}
                  role="region"
                  tabIndex={0}
                  aria-label="Editorial reading queue carousel"
                  onKeyDown={handleCarouselKeyDown}
                  className="scrollbar-none flex snap-x snap-mandatory items-end gap-5 overflow-x-auto px-2 py-4 focus:outline-none sm:gap-7 sm:px-4"
                >
                  {queueItems.map((entry, idx) => {
                    const isSelected = idx === safeIndex
                    return (
                      <button
                        key={entry.book.id}
                        ref={(el) => {
                          itemRefs.current[idx] = el
                        }}
                        type="button"
                        onClick={() => selectBookAt(idx)}
                        aria-pressed={isSelected}
                        aria-label={`${entry.book.title} (${entry.progress}% complete)`}
                        className={cn(
                          'group relative flex shrink-0 cursor-pointer snap-center flex-col items-center text-left transition-all duration-300 focus-visible:outline-none',
                          isSelected
                            ? 'z-10 w-44 -translate-y-2 scale-105 sm:w-52'
                            : 'w-32 translate-y-0 scale-95 opacity-75 hover:opacity-100 sm:w-40',
                        )}
                      >
                        <div
                          className={cn(
                            'relative w-full rounded-2xl transition-shadow duration-300',
                            isSelected
                              ? 'ring-3 ring-[#C25943]/40 shadow-[0_26px_46px_-12px_rgba(24,20,16,0.42)] dark:ring-rose-400/50'
                              : 'shadow-[0_14px_24px_-10px_rgba(24,20,16,0.28)]',
                          )}
                        >
                          <BookCover
                            title={entry.book.title}
                            author={entry.book.author}
                            subject={entry.book.subject}
                            callNumber={entry.book.callNumber}
                            coverUrl={entry.book.coverUrl}
                            motif={entry.book.coverMotif}
                            accent={entry.book.coverAccent}
                            secondary={entry.book.coverSecondary}
                            size="md"
                            className={isSelected ? 'rounded-2xl' : 'rounded-xl'}
                          />
                          {/* Subtle Progress Pill Overlay */}
                          <span className="absolute right-2.5 bottom-2.5 rounded-full bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                            {entry.progress}%
                          </span>
                        </div>

                        <p
                          className={cn(
                            'mt-3 w-full truncate text-center font-display text-xs font-bold',
                            isSelected
                              ? 'text-[#1A1613] dark:text-white'
                              : 'text-[#6C6257] dark:text-slate-400',
                          )}
                        >
                          {entry.book.title}
                        </p>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Dynamic Selected Book Showcase & Progress Controls */}
              <div className="grid gap-6 rounded-2xl border border-[#E7DCC9] bg-[#FFFDF8] p-6 shadow-[0_12px_32px_-16px_rgba(28,24,20,0.18)] lg:grid-cols-12 lg:p-8 dark:border-slate-800 dark:bg-[#121B2E]">
                {/* Editorial Book Details */}
                <div className="space-y-4 lg:col-span-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        selectedItem.borrowedTransaction?.status === 'overdue'
                          ? 'error'
                          : selectedItem.borrowedTransaction
                            ? 'teal'
                            : 'blue'
                      }
                    >
                      {selectedItem.sourceLabel}
                    </Badge>
                    <Badge variant="neutral">{selectedItem.book.subject}</Badge>
                    <Badge variant="neutral">{selectedItem.book.difficulty}</Badge>
                    {selectedAvailability?.primaryRack && selectedAvailability.primaryCopy ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F4EDE1] px-2.5 py-0.5 text-xs font-semibold text-[#5E5347] dark:bg-slate-800 dark:text-slate-300">
                        <MapPin className="h-3 w-3 text-[#C25943]" aria-hidden="true" />
                        Rack {selectedAvailability.primaryRack.code} · Shelf{' '}
                        {selectedAvailability.primaryCopy.shelfNumber ?? 1}
                      </span>
                    ) : null}
                  </div>

                  <div>
                    <h2 className="font-editorial text-2xl font-bold text-[#1A1613] sm:text-3xl dark:text-white">
                      {selectedItem.book.title}
                    </h2>
                    <p className="mt-1 text-sm font-medium text-[#6C6257] dark:text-slate-300">
                      by {selectedItem.book.author}
                      {selectedItem.book.publicationYear
                        ? ` · ${selectedItem.book.publicationYear}`
                        : ''}
                      {selectedItem.book.pages ? ` · ${selectedItem.book.pages} pages` : ''}
                    </p>
                  </div>

                  <p className="max-w-2xl text-sm leading-relaxed text-[#4F473E] dark:text-slate-300">
                    {selectedItem.book.description}
                  </p>

                  {selectedItem.borrowedTransaction ? (
                    <div className="inline-flex flex-wrap items-center gap-4 rounded-xl border border-[#EAE0CF] bg-[#FAF6EE] px-4 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900/60">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#1A1613] dark:text-slate-100">
                        <CalendarClock className="h-4 w-4 text-[#C25943]" aria-hidden="true" />
                        Due date: {selectedItem.borrowedTransaction.dueAt} (Demo schedule)
                      </span>
                      <span className="text-[#6C6257] dark:text-slate-400">
                        Copy ID: {selectedItem.borrowedTransaction.copyId}
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6C6257] dark:text-slate-400">
                      {selectedAvailability && selectedAvailability.availableCopies > 0
                        ? `${selectedAvailability.availableCopies} physical ${selectedAvailability.availableCopies === 1 ? 'copy' : 'copies'} currently available on shelf.`
                        : 'Saved in your library reading list. Physical copy tracking only (no simulated e-reader).'}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <Link to={`/books/${selectedItem.book.id}`}>
                      <Button variant="outline">
                        <span>View Book Details</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </Link>

                    {selectedAvailability?.primaryRack && selectedAvailability.primaryCopy ? (
                      <Button
                        variant="primary"
                        onClick={() => {
                          setNavigationTarget(
                            selectedItem.book.id,
                            selectedAvailability.primaryCopy?.id ?? null,
                          )
                          navigate(`/navigate?bookId=${selectedItem.book.id}`)
                        }}
                      >
                        <Compass className="h-4 w-4" aria-hidden="true" />
                        <span>Navigate to Book</span>
                      </Button>
                    ) : null}

                    <Button
                      variant="ghost"
                      onClick={() => {
                        toggleFavorite(selectedItem.book.id)
                        pushToast({
                          title: isFavorited ? 'Removed from Favorites' : 'Saved to Favorites',
                          description: selectedItem.book.title,
                          tone: 'info',
                        })
                      }}
                    >
                      <Heart
                        className={cn('h-4 w-4', isFavorited ? 'fill-rose-500 text-rose-500' : '')}
                        aria-hidden="true"
                      />
                      <span>{isFavorited ? 'Favorited' : 'Favorite'}</span>
                    </Button>
                  </div>
                </div>

                {/* Progress Tracker Column */}
                <div className="flex flex-col justify-between space-y-5 rounded-2xl border border-[#EAE0CF] bg-[#FAF6EE] p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold tracking-wider text-[#6C6257] uppercase dark:text-slate-400">
                        Reading Progress
                      </span>
                      <span
                        data-testid="selected-reading-progress"
                        className="font-display text-2xl font-extrabold text-[#C25943] dark:text-rose-400"
                      >
                        {selectedItem.progress}%
                      </span>
                    </div>

                    <div className="h-3 w-full overflow-hidden rounded-full bg-[#E5DAC8] dark:bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${selectedItem.progress}%`,
                          background: `linear-gradient(90deg, ${selectedItem.book.coverAccent}, #C25943)`,
                        }}
                      />
                    </div>

                    {selectedItem.book.pages ? (
                      <p className="text-xs text-[#6C6257] dark:text-slate-400">
                        Estimated bookmark: ~
                        {Math.round((selectedItem.progress / 100) * selectedItem.book.pages)} of{' '}
                        {selectedItem.book.pages} pages
                      </p>
                    ) : null}

                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-[#5F564D] dark:text-slate-300">
                        Adjust reading progress
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={2}
                        value={selectedItem.progress}
                        onChange={(e) =>
                          updateReadingProgress(selectedItem.book.id, Number(e.target.value))
                        }
                        aria-label="Update reading progress percentage"
                        className="w-full cursor-pointer accent-[#C25943]"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-[#E5DAC8] pt-4 dark:border-slate-800">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={selectedItem.progress <= 0}
                      onClick={() => applyProgress(selectedItem.book, selectedItem.progress - 10)}
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>10%</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={selectedItem.progress >= 100}
                      onClick={() => applyProgress(selectedItem.book, selectedItem.progress + 10)}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>+10%</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={selectedItem.progress === 100}
                      onClick={() => applyProgress(selectedItem.book, 100)}
                      className="ml-auto"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{selectedItem.progress === 100 ? 'Completed' : 'Mark Complete'}</span>
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
