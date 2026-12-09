import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  BookmarkPlus,
  CalendarClock,
  Check,
  Compass,
  Heart,
  Layers,
  MapPin,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Container } from '@/components/layout'
import { Badge, BookCover, Button, Card, EmptyState, Select } from '@/components/ui'
import { BookCard } from '@/features/books/BookCard'
import { FloorMiniMap } from '@/features/books/FloorMiniMap'
import { getBookAvailability, getSimilarBooks } from '@/features/books/catalogUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import { cn } from '@/utils/cn'

/**
 * Page 3 — Detailed book profile, physical copy selection, shelf minimap, reservation, and navigation launch.
 */
export function BookDetailsPage() {
  const { bookId } = useParams<{ bookId: string }>()
  const navigate = useNavigate()

  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const favorites = useLibraryStore((state) => state.favorites)
  const readingLists = useLibraryStore((state) => state.readingLists)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite)
  const recordBookView = useLibraryStore((state) => state.recordBookView)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const createReservation = useLibraryStore((state) => state.createReservation)
  const addBookToReadingList = useLibraryStore((state) => state.addBookToReadingList)
  const pushToast = useToastStore((state) => state.push)

  const book = books.find((b) => b.id === bookId)
  const bookCopies = useMemo(() => copies.filter((c) => c.bookId === bookId), [copies, bookId])
  const [selectedCopyId, setSelectedCopyId] = useState<string>('')
  const [selectedListId, setSelectedListId] = useState<string>('')

  useEffect(() => {
    if (book) {
      recordBookView(book.id)
    }
  }, [book, recordBookView])

  const effectiveCopy = useMemo(() => {
    if (selectedCopyId) {
      const match = bookCopies.find((c) => c.id === selectedCopyId)
      if (match) return match
    }
    return bookCopies.find((c) => c.status === 'available') ?? bookCopies[0] ?? null
  }, [bookCopies, selectedCopyId])

  if (!book) {
    return (
      <Container size="md" className="py-12">
        <EmptyState
          title="Book record not found"
          description="This title does not exist in the current demonstration catalog."
          action={
            <Link to="/explore">
              <Button variant="primary" size="sm">
                Browse Catalog
              </Button>
            </Link>
          }
        />
      </Container>
    )
  }

  const availability = getBookAvailability(book.id, copies, layout)
  const isFavorite = favorites.includes(book.id)
  const activeRack = effectiveCopy?.rackId
    ? layout.racks.find((r) => r.id === effectiveCopy.rackId)
    : availability.primaryRack
  const activeFloor = activeRack ? layout.floors.find((f) => f.id === activeRack.floorId) : null
  const activeSection = activeRack
    ? layout.sections.find((s) => s.id === activeRack.sectionId)
    : null

  const studentLists = readingLists.filter((list) => list.studentId === activeStudentId)
  const targetListId = selectedListId || studentLists[0]?.id || ''
  const similarBooks = getSimilarBooks(book, books, copies, layout, 4)

  const handleNavigateToBook = () => {
    setNavigationTarget(book.id, effectiveCopy?.id ?? null)
    navigate(`/navigate?bookId=${book.id}${effectiveCopy ? `&copyId=${effectiveCopy.id}` : ''}`)
  }

  const handleReserve = () => {
    const result = createReservation(
      book.id,
      effectiveCopy?.status === 'available' ? effectiveCopy.id : undefined,
    )
    pushToast({
      title: result.ok ? 'Reservation created (Demo)' : 'Reservation unavailable',
      description: result.message,
      tone: result.ok ? 'success' : 'warning',
    })
  }

  const handleAddToList = () => {
    if (!targetListId) return
    addBookToReadingList(targetListId, book.id)
    const listName = studentLists.find((l) => l.id === targetListId)?.name ?? 'Reading List'
    pushToast({
      title: 'Added to reading list',
      description: `${book.title} → ${listName}`,
      tone: 'success',
    })
  }

  return (
    <Container size="xl" className="space-y-12">
      <div>
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--is-text-muted)] hover:text-[var(--is-text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Explore Books</span>
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left column: cover & actions */}
        <div className="space-y-5 lg:col-span-4">
          <div className="flex justify-center rounded-3xl border border-[var(--is-border)] bg-[var(--is-surface)] p-8 shadow-[var(--is-shadow-sm)]">
            <BookCover
              title={book.title}
              author={book.author}
              subject={book.subject}
              callNumber={book.callNumber}
              coverUrl={book.coverUrl}
              motif={book.coverMotif}
              accent={book.coverAccent}
              secondary={book.coverSecondary}
              size="lg"
            />
          </div>

          <Card className="space-y-3">
            <Button
              variant="secondary"
              size="lg"
              className="w-full"
              disabled={!activeRack}
              onClick={handleNavigateToBook}
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Navigate to Book</span>
            </Button>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="primary"
                size="md"
                onClick={handleReserve}
                disabled={availability.availableCopies === 0}
              >
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                <span>Reserve Book</span>
              </Button>
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  toggleFavorite(book.id)
                  pushToast({
                    title: isFavorite ? 'Removed from favorites' : 'Added to favorites',
                    description: book.title,
                    tone: 'info',
                  })
                }}
              >
                <Heart
                  className={cn('h-4 w-4', isFavorite && 'fill-brand-error text-brand-error')}
                  aria-hidden="true"
                />
                <span>{isFavorite ? 'Saved' : 'Favorite'}</span>
              </Button>
            </div>

            {studentLists.length > 0 ? (
              <div className="space-y-2 border-t border-[var(--is-border)] pt-3">
                <Select
                  label="Add to Reading List"
                  value={targetListId}
                  onChange={(e) => setSelectedListId(e.target.value)}
                >
                  {studentLists.map((list) => (
                    <option key={list.id} value={list.id}>
                      {list.name}
                    </option>
                  ))}
                </Select>
                <Button variant="outline" size="sm" className="w-full" onClick={handleAddToList}>
                  <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add to Selected List</span>
                </Button>
              </div>
            ) : null}
          </Card>
        </div>

        {/* Right column: metadata, physical copies & shelf location */}
        <div className="space-y-6 lg:col-span-8">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="blue">{book.subject}</Badge>
              <Badge variant="neutral">{book.difficulty}</Badge>
              <Badge variant="teal">Call: {book.callNumber}</Badge>
              {book.edition ? <Badge variant="neutral">{book.edition}</Badge> : null}
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--is-text)] sm:text-4xl">
              {book.title}
            </h1>
            <p className="text-base font-medium text-[var(--is-text-secondary)]">{book.author}</p>
            <p className="text-sm leading-relaxed text-[var(--is-text-muted)]">
              {book.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {book.topics.map((topic) => (
              <span
                key={topic}
                className="rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] px-2.5 py-1 text-xs text-[var(--is-text-secondary)]"
              >
                {topic}
              </span>
            ))}
          </div>

          {/* Verified metadata where present */}
          {book.publisher || book.publicationYear || book.isbn ? (
            <Card className="grid gap-4 sm:grid-cols-3">
              {book.publisher ? (
                <div>
                  <span className="text-xs text-[var(--is-text-muted)]">Publisher</span>
                  <p className="text-sm font-medium text-[var(--is-text)]">{book.publisher}</p>
                </div>
              ) : null}
              {book.publicationYear ? (
                <div>
                  <span className="text-xs text-[var(--is-text-muted)]">Year</span>
                  <p className="text-sm font-medium text-[var(--is-text)]">
                    {book.publicationYear}
                  </p>
                </div>
              ) : null}
              {book.isbn ? (
                <div>
                  <span className="text-xs text-[var(--is-text-muted)]">ISBN</span>
                  <p className="text-sm font-medium text-[var(--is-text)]">{book.isbn}</p>
                </div>
              ) : null}
            </Card>
          ) : null}

          {/* Copy breakdown */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-4">
              <span className="text-xs text-[var(--is-text-muted)]">Available Copies (Demo)</span>
              <p className="mt-1 font-display text-2xl font-bold text-brand-success">
                {availability.availableCopies}
              </p>
            </Card>
            <Card className="p-4">
              <span className="text-xs text-[var(--is-text-muted)]">Borrowed Copies (Demo)</span>
              <p className="mt-1 font-display text-2xl font-bold text-brand-blue dark:text-[#E1B86A]">
                {availability.borrowedCopies}
              </p>
            </Card>
            <Card className="p-4">
              <span className="text-xs text-[var(--is-text-muted)]">Reserved Copies (Demo)</span>
              <p className="mt-1 font-display text-2xl font-bold text-brand-warning">
                {availability.reservedCopies}
              </p>
            </Card>
          </div>

          {availability.availableCopies === 0 ? (
            <div className="rounded-2xl border border-brand-warning/40 bg-brand-warning/10 p-4 text-sm text-[var(--is-text)]">
              All demonstration copies of this title are currently borrowed or reserved. Explore the
              available alternative titles below or check back after return processing.
            </div>
          ) : null}

          {/* Assigned Rack/Shelf + Miniature Location Preview */}
          <Card className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[var(--is-text)]">
                  Assigned Shelf Location
                </h2>
              </div>
              {activeRack && effectiveCopy ? (
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-[var(--is-text-muted)]">Floor</dt>
                    <dd className="font-medium text-[var(--is-text)]">
                      {activeFloor?.shortName ?? activeRack.floorId}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--is-text-muted)]">Section</dt>
                    <dd className="font-medium text-[var(--is-text)]">
                      {activeSection?.name ?? activeRack.sectionId}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--is-text-muted)]">Rack Number</dt>
                    <dd className="font-semibold text-brand-teal">Rack {activeRack.code}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--is-text-muted)]">Shelf Number</dt>
                    <dd className="font-semibold text-[var(--is-text)]">
                      Shelf {effectiveCopy.shelfNumber ?? '—'}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-sm text-[var(--is-text-muted)]">
                  Selected copy does not currently have an assigned shelf.
                </p>
              )}
            </div>

            {activeRack ? (
              <FloorMiniMap
                layout={layout}
                floorId={activeRack.floorId}
                highlightRackId={activeRack.id}
              />
            ) : null}
          </Card>

          {/* Physical Copy Selector */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers
                  className="h-4 w-4 text-brand-blue dark:text-[#E1B86A]"
                  aria-hidden="true"
                />
                <h2 className="font-display text-base font-semibold text-[var(--is-text)]">
                  Physical Copies ({bookCopies.length})
                </h2>
              </div>
              <span className="text-xs text-[var(--is-text-muted)]">
                Select a copy before navigating
              </span>
            </div>

            <div className="space-y-2">
              {bookCopies.map((copy) => {
                const rack = layout.racks.find((r) => r.id === copy.rackId)
                const isSelected = effectiveCopy?.id === copy.id
                return (
                  <button
                    key={copy.id}
                    type="button"
                    onClick={() => setSelectedCopyId(copy.id)}
                    className={cn(
                      'flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors',
                      isSelected
                        ? 'border-brand-blue bg-brand-blue/5 dark:border-brand-cyan dark:bg-brand-cyan/10'
                        : 'border-[var(--is-border)] hover:bg-[var(--is-surface-muted)]',
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'flex h-5 w-5 items-center justify-center rounded-full border',
                          isSelected
                            ? 'border-brand-blue bg-brand-blue text-white'
                            : 'border-[var(--is-border-strong)]',
                        )}
                      >
                        {isSelected ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                      </span>
                      <div>
                        <p className="font-mono text-xs font-semibold text-[var(--is-text)]">
                          {copy.accessionNumber}
                        </p>
                        <p className="text-xs text-[var(--is-text-muted)]">
                          {rack ? `Rack ${rack.code} · Shelf ${copy.shelfNumber}` : 'Unassigned'} ·
                          Condition: {copy.condition}
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant={
                        copy.status === 'available'
                          ? 'success'
                          : copy.status === 'reserved'
                            ? 'warning'
                            : copy.status === 'borrowed'
                              ? 'blue'
                              : 'error'
                      }
                    >
                      {copy.status}
                    </Badge>
                  </button>
                )
              })}
            </div>
          </Card>
        </div>
      </div>

      {/* Similar & Alternative Books */}
      <section aria-labelledby="similar-books-heading" className="space-y-5">
        <h2
          id="similar-books-heading"
          className="font-display text-2xl font-bold text-[var(--is-text)]"
        >
          {availability.availableCopies === 0
            ? 'Available Alternatives & Similar Books'
            : 'Similar & Related Books'}
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {similarBooks.map((similar) => (
            <BookCard key={similar.id} book={similar} />
          ))}
        </div>
      </section>
    </Container>
  )
}
