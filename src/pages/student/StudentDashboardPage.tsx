import { useMemo, useRef } from 'react'
import {
  ArrowRight,
  BookOpen,
  Bot,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  Layers,
  MapPin,
  QrCode,
  Sparkles,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, BookCover, Button, Card } from '@/components/ui'
import { ALL_SUBJECTS } from '@/data/books'
import { buildContentRecommendations, getBookAvailability } from '@/features/books/catalogUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import { cn } from '@/utils/cn'

/**
 * Page 13 — Book-centric Student Dashboard featuring Top 10 carousel, Continue Reading, Subjects, and Recommendation Rail.
 */
export function StudentDashboardPage() {
  const navigate = useNavigate()
  const carouselRef = useRef<HTMLDivElement | null>(null)

  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const students = useLibraryStore((state) => state.students)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const favorites = useLibraryStore((state) => state.favorites)
  const recentlyViewedIds = useLibraryStore((state) => state.recentlyViewedIds)
  const transactions = useLibraryStore((state) => state.transactions)
  const reservations = useLibraryStore((state) => state.reservations)
  const readingProgressByBookId = useLibraryStore((state) => state.readingProgressByBookId)
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite)
  const updateReadingProgress = useLibraryStore((state) => state.updateReadingProgress)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const pushToast = useToastStore((state) => state.push)

  const activeStudent = students.find((s) => s.id === activeStudentId) ?? students[0]

  const recommendations = useMemo(
    () =>
      buildContentRecommendations({
        books,
        copies,
        layout,
        student: activeStudent,
        favoriteIds: favorites,
        recentlyViewedIds,
        limit: 14,
      }),
    [books, copies, layout, activeStudent, favorites, recentlyViewedIds],
  )

  const top10Picks = recommendations.slice(0, 10)
  const rightRailPicks = recommendations.slice(0, 4)

  const activeBorrowings = transactions.filter(
    (t) => t.studentId === activeStudentId && t.status !== 'returned',
  )
  const activeReservations = reservations.filter(
    (r) =>
      r.studentId === activeStudentId &&
      (r.status === 'pending' || r.status === 'approved' || r.status === 'ready'),
  )
  const recentBooks = recentlyViewedIds
    .map((id) => books.find((b) => b.id === id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b))
    .slice(0, 4)

  const scrollCarousel = (direction: -1 | 1) => {
    const el = carouselRef.current
    if (!el) return
    el.scrollBy({ left: direction * 340, behavior: 'smooth' })
  }

  return (
    <div className="space-y-6">
      {/* Personalized Greeting Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-brand-teal uppercase">
            My Dashboard · {activeStudent.department}
          </p>
          <h1 className="font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            Welcome back, {activeStudent.name.split(' ')[0]}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/student/scan">
            <Button variant="outline" size="sm">
              <QrCode className="h-4 w-4 text-brand-teal" aria-hidden="true" />
              <span>Scan QR</span>
            </Button>
          </Link>
          <Link to="/navigate">
            <Button variant="primary" size="sm">
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>3D Navigator</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Split: Book-Centric Center + Right Recommendation Rail */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left/Center Main Content */}
        <div className="min-w-0 space-y-8 xl:col-span-8">
          {/* Top 10 Personalized Book Picks Carousel with Oversized Ranking Numbers */}
          <section aria-labelledby="top-10-heading" className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2
                  id="top-10-heading"
                  className="font-display text-lg font-bold text-[var(--is-text)]"
                >
                  Top 10 Personalized Book Picks
                </h2>
                <p className="text-xs text-[var(--is-text-muted)]">
                  Ranked by your {activeStudent.interests.slice(0, 3).join(', ')} interests (Demo)
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  aria-label="Scroll picks left"
                  onClick={() => scrollCarousel(-1)}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label="Scroll picks right"
                  onClick={() => scrollCarousel(1)}
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div
              ref={carouselRef}
              className="flex w-full max-w-full gap-5 overflow-x-auto pb-3 snap-x snap-mandatory"
            >
              {top10Picks.map((item, idx) => {
                const isFav = favorites.includes(item.book.id)
                const rack = item.availability.primaryRack
                return (
                  <article
                    key={item.book.id}
                    className="group relative flex w-56 shrink-0 snap-start flex-col justify-between rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)] p-3.5 shadow-[var(--is-shadow-sm)] transition-all hover:-translate-y-1 hover:shadow-[var(--is-shadow-md)]"
                  >
                    <div className="relative pl-6 pt-1">
                      {/* Oversized Ranking Number Behind Cover */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-2 left-0 z-0 font-display text-6xl font-extrabold tracking-tighter text-slate-200 select-none dark:text-slate-800"
                      >
                        {idx + 1}
                      </span>

                      <div className="relative z-10">
                        <Link to={`/books/${item.book.id}`}>
                          <BookCover
                            title={item.book.title}
                            author={item.book.author}
                            subject={item.book.subject}
                            callNumber={item.book.callNumber}
                            accent={item.book.coverAccent}
                            secondary={item.book.coverSecondary}
                            size="md"
                            className="shadow-md transition-transform duration-200 group-hover:scale-[1.02]"
                          />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            toggleFavorite(item.book.id)
                            pushToast({
                              title: isFav ? 'Removed from favorites' : 'Bookmarked to favorites',
                              description: item.book.title,
                              tone: 'info',
                            })
                          }}
                          aria-label={isFav ? 'Remove bookmark' : 'Bookmark book'}
                          className="absolute top-2 right-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-slate-950/65 text-white backdrop-blur-xs"
                        >
                          <Heart
                            className={cn(
                              'h-3.5 w-3.5',
                              isFav ? 'fill-red-400 text-red-400' : 'text-white',
                            )}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <Link to={`/books/${item.book.id}`}>
                        <h3 className="line-clamp-1 font-display text-sm font-semibold text-[var(--is-text)] hover:text-brand-blue dark:hover:text-brand-cyan">
                          {item.book.title}
                        </h3>
                      </Link>
                      <p className="truncate text-xs text-[var(--is-text-muted)]">
                        {item.book.author}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] font-medium text-brand-teal">
                          {rack ? `Rack ${rack.code}` : 'Catalog'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setNavigationTarget(
                              item.book.id,
                              item.availability.primaryCopy?.id ?? null,
                            )
                            navigate(`/navigate?bookId=${item.book.id}`)
                          }}
                          className="cursor-pointer text-[11px] font-semibold text-brand-blue hover:underline dark:text-brand-cyan"
                        >
                          3D Route →
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          {/* Continue Reading & Upcoming Due Dates */}
          <section aria-labelledby="continue-reading-heading" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2
                id="continue-reading-heading"
                className="font-display text-lg font-bold text-[var(--is-text)]"
              >
                Continue Reading & Borrowed Books
              </h2>
              <Link
                to="/student/library"
                className="text-xs font-semibold text-brand-blue hover:underline dark:text-brand-cyan"
              >
                Open My Library →
              </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {activeBorrowings.map((txn) => {
                const book = books.find((b) => b.id === txn.bookId)
                if (!book) return null
                const progress = readingProgressByBookId[book.id] ?? txn.readingProgress
                const avail = getBookAvailability(book.id, copies, layout)
                return (
                  <Card key={txn.id} className="flex min-w-0 gap-3.5 p-4">
                    <Link to={`/books/${book.id}`} className="shrink-0">
                      <BookCover
                        title={book.title}
                        author={book.author}
                        subject={book.subject}
                        accent={book.coverAccent}
                        secondary={book.coverSecondary}
                        size="sm"
                      />
                    </Link>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/books/${book.id}`} className="min-w-0">
                          <h3 className="truncate font-display text-sm font-semibold text-[var(--is-text)]">
                            {book.title}
                          </h3>
                        </Link>
                        <Badge variant={txn.status === 'overdue' ? 'error' : 'teal'}>
                          Due {txn.dueAt}
                        </Badge>
                      </div>
                      <p className="truncate text-xs text-[var(--is-text-muted)]">{book.author}</p>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-[var(--is-text-muted)]">
                          <span>Progress</span>
                          <span className="font-semibold text-[var(--is-text)]">{progress}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--is-surface-muted)]">
                          <div
                            className="h-full rounded-full bg-brand-teal transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const next = Math.min(100, progress + 10)
                            updateReadingProgress(book.id, next)
                            pushToast({
                              title: 'Reading progress updated',
                              description: `${book.title}: ${next}%`,
                              tone: 'success',
                            })
                          }}
                        >
                          Resume (+10%)
                        </Button>
                        {avail.primaryRack ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setNavigationTarget(book.id, avail.primaryCopy?.id ?? null)
                              navigate(`/navigate?bookId=${book.id}`)
                            }}
                          >
                            Locate Rack
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          </section>

          {/* Discover Subjects */}
          <section aria-labelledby="discover-subjects-heading" className="space-y-3">
            <h2
              id="discover-subjects-heading"
              className="font-display text-lg font-bold text-[var(--is-text)]"
            >
              Discover Subjects
            </h2>
            <div className="flex flex-wrap gap-2">
              {ALL_SUBJECTS.slice(0, 10).map((subject) => (
                <Link
                  key={subject}
                  to={`/explore?subject=${encodeURIComponent(subject)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)] px-3 py-1.5 text-xs font-medium text-[var(--is-text-secondary)] shadow-xs transition-colors hover:border-brand-blue hover:text-brand-blue dark:hover:border-brand-cyan dark:hover:text-brand-cyan"
                >
                  <Layers className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                  <span>{subject}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Recently Viewed & Saved */}
          <section aria-labelledby="recent-viewed-heading" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2
                id="recent-viewed-heading"
                className="font-display text-lg font-bold text-[var(--is-text)]"
              >
                Recently Viewed & Saved
              </h2>
              <Link
                to="/student/favorites"
                className="text-xs font-semibold text-brand-blue hover:underline dark:text-brand-cyan"
              >
                Favorites ({favorites.length}) →
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {recentBooks.map((book) => {
                const avail = getBookAvailability(book.id, copies, layout)
                return (
                  <Link key={book.id} to={`/books/${book.id}`} className="block">
                    <Card interactive className="flex items-center gap-3 p-3">
                      <BookCover
                        title={book.title}
                        author={book.author}
                        subject={book.subject}
                        accent={book.coverAccent}
                        secondary={book.coverSecondary}
                        size="xs"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-display text-xs font-semibold text-[var(--is-text)]">
                          {book.title}
                        </p>
                        <p className="truncate text-[11px] text-[var(--is-text-muted)]">
                          {avail.availableCopies} free ·{' '}
                          {avail.primaryRack ? `Rack ${avail.primaryRack.code}` : 'Catalog'}
                        </p>
                      </div>
                    </Card>
                  </Link>
                )
              })}
            </div>
          </section>
        </div>

        {/* Dedicated Right-Hand Recommendation & Shortcut Panel */}
        <aside className="min-w-0 space-y-4 xl:col-span-4">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="h-4 w-4 text-brand-blue dark:text-brand-cyan"
                  aria-hidden="true"
                />
                <h2 className="font-display text-base font-bold text-[var(--is-text)]">
                  Recommended For You
                </h2>
              </div>
              <Link
                to="/student/recommendations"
                className="text-xs font-semibold text-brand-blue hover:underline dark:text-brand-cyan"
              >
                View all
              </Link>
            </div>

            <div className="space-y-3">
              {rightRailPicks.map((rec) => {
                const floor = rec.availability.primaryRack
                  ? layout.floors.find((f) => f.id === rec.availability.primaryRack?.floorId)
                  : null
                return (
                  <div
                    key={rec.book.id}
                    className="flex gap-3 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3"
                  >
                    <Link to={`/books/${rec.book.id}`} className="shrink-0">
                      <BookCover
                        title={rec.book.title}
                        author={rec.book.author}
                        subject={rec.book.subject}
                        accent={rec.book.coverAccent}
                        secondary={rec.book.coverSecondary}
                        size="xs"
                      />
                    </Link>
                    <div className="min-w-0 flex-1 space-y-1">
                      <Link to={`/books/${rec.book.id}`}>
                        <h3 className="line-clamp-1 font-display text-xs font-bold text-[var(--is-text)] hover:text-brand-blue">
                          {rec.book.title}
                        </h3>
                      </Link>
                      <p className="truncate text-[11px] text-[var(--is-text-muted)]">
                        {rec.book.author}
                      </p>
                      <p className="line-clamp-1 text-[11px] font-medium text-brand-teal">
                        {rec.reasons[0]}
                      </p>
                      <div className="flex items-center justify-between pt-1 text-[11px]">
                        <span className="text-[var(--is-text-secondary)]">
                          {rec.availability.availableCopies > 0
                            ? `${rec.availability.availableCopies} free · ${floor?.shortName ?? ''}`
                            : 'Waitlist'}
                        </span>
                        {rec.availability.primaryRack ? (
                          <button
                            type="button"
                            onClick={() => {
                              setNavigationTarget(
                                rec.book.id,
                                rec.availability.primaryCopy?.id ?? null,
                              )
                              navigate(`/navigate?bookId=${rec.book.id}`)
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 font-semibold text-brand-blue hover:underline dark:text-brand-cyan"
                          >
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            <span>Rack {rec.availability.primaryRack.code}</span>
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>

          {/* Reservation Updates */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                <h2 className="font-display text-sm font-bold text-[var(--is-text)]">
                  Reservation Updates ({activeReservations.length})
                </h2>
              </div>
              <Link
                to="/student/reservations"
                className="text-xs font-semibold text-brand-blue hover:underline"
              >
                Manage
              </Link>
            </div>
            {activeReservations.length === 0 ? (
              <p className="text-xs text-[var(--is-text-muted)]">No active reservations.</p>
            ) : (
              <div className="space-y-2">
                {activeReservations.slice(0, 3).map((res) => {
                  const b = books.find((bk) => bk.id === res.bookId)
                  return (
                    <div
                      key={res.id}
                      className="flex items-center justify-between rounded-xl border border-[var(--is-border)] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--is-text)]">
                          {b?.title ?? res.bookId}
                        </p>
                        <p className="text-[11px] text-[var(--is-text-muted)]">
                          Rack {res.rackCode} · Shelf {res.shelfNumber}
                        </p>
                      </div>
                      <Badge variant={res.status === 'ready' ? 'success' : 'warning'}>
                        {res.status}
                      </Badge>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          {/* Quick Shortcuts + AI Library Assistant CTA at Bottom */}
          <div className="grid grid-cols-2 gap-2.5">
            <Link to="/navigate">
              <Card interactive className="flex items-center gap-2.5 p-3.5">
                <Compass className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                <span className="text-xs font-semibold text-[var(--is-text)]">3D Map</span>
              </Card>
            </Link>
            <Link to="/student/scan">
              <Card interactive className="flex items-center gap-2.5 p-3.5">
                <QrCode className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                <span className="text-xs font-semibold text-[var(--is-text)]">QR Scan</span>
              </Card>
            </Link>
          </div>

          <Link to="/assistant" className="block">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand-cyan/30 bg-brand-navy p-4 text-white shadow-[var(--is-shadow-md)] transition-transform hover:-translate-y-0.5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-cyan/15 text-brand-cyan">
                  <Bot className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-sm font-bold">AI Library Assistant</p>
                  <p className="text-xs text-slate-300">Ask for books, racks, or alternatives</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-brand-cyan" aria-hidden="true" />
            </div>
          </Link>

          <Link to="/explore" className="block">
            <Button variant="outline" size="sm" className="w-full">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Browse Full Catalog ({books.length})</span>
            </Button>
          </Link>
        </aside>
      </div>
    </div>
  )
}
