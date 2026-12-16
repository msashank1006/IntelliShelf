import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  ArrowRight,
  BookOpen,
  Bot,
  BrainCircuit,
  Calculator,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Code2,
  Compass,
  Cpu,
  Database,
  Globe,
  Heart,
  MapPin,
  Network,
  QrCode,
  Shield,
  Sparkles,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { DashboardSubNav } from '@/components/layout'
import {
  AnimatedCounter,
  Badge,
  BentoCard,
  BookCover,
  Button,
  Card,
  InteractiveLibraryCalendar,
} from '@/components/ui'
import { buildContentRecommendations, getBookAvailability } from '@/features/books/catalogUtils'
import { computeLoanMetrics } from '@/features/books/circulationUtils'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { SubjectCategory } from '@/types/library'
import { cn } from '@/utils/cn'

const RANK_STYLES: Array<{
  numeral: string
  coverAccent: string
  coverSecondary: string
}> = [
  { numeral: '#7C3AED', coverAccent: '#4C1D95', coverSecondary: '#7C3AED' }, // 1. Rich Purple
  { numeral: '#0284C7', coverAccent: '#075985', coverSecondary: '#0284C7' }, // 2. Ocean Blue
  { numeral: '#EAB308', coverAccent: '#B45309', coverSecondary: '#EAB308' }, // 3. Golden Yellow
  { numeral: '#10B981', coverAccent: '#065F46', coverSecondary: '#10B981' }, // 4. Emerald Green
  { numeral: '#EA580C', coverAccent: '#9A3412', coverSecondary: '#EA580C' }, // 5. Burnt Orange
  { numeral: '#DC2626', coverAccent: '#991B1B', coverSecondary: '#DC2626' }, // 6. Ruby Red
  { numeral: '#4F46E5', coverAccent: '#312E81', coverSecondary: '#4F46E5' }, // 7. Indigo
  { numeral: '#E11D48', coverAccent: '#9F1239', coverSecondary: '#E11D48' }, // 8. Rose
  { numeral: '#0D9488', coverAccent: '#115E59', coverSecondary: '#14B8A6' }, // 9. Turquoise
  { numeral: '#B45309', coverAccent: '#78350F', coverSecondary: '#D4A64F' }, // 10. Bronze Gold
]

const DISCOVER_SUBJECTS: Array<{
  subject: SubjectCategory
  icon: typeof Code2
  accentClass: string
}> = [
  { subject: 'Algorithms', icon: BrainCircuit, accentClass: 'text-amber-600 dark:text-amber-400' },
  { subject: 'Data Structures', icon: Cpu, accentClass: 'text-violet-600 dark:text-violet-400' },
  { subject: 'Operating Systems', icon: Cpu, accentClass: 'text-teal-600 dark:text-teal-400' },
  { subject: 'DBMS', icon: Database, accentClass: 'text-blue-600 dark:text-blue-400' },
  { subject: 'Computer Networks', icon: Network, accentClass: 'text-cyan-600 dark:text-cyan-400' },
  {
    subject: 'Artificial Intelligence',
    icon: Sparkles,
    accentClass: 'text-indigo-600 dark:text-indigo-400',
  },
  { subject: 'Cybersecurity', icon: Shield, accentClass: 'text-rose-600 dark:text-rose-400' },
  { subject: 'Web Development', icon: Globe, accentClass: 'text-sky-600 dark:text-sky-400' },
  {
    subject: 'Cloud Computing',
    icon: Cloud,
    accentClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    subject: 'Engineering Mathematics',
    icon: Calculator,
    accentClass: 'text-orange-600 dark:text-orange-400',
  },
  { subject: 'Python', icon: Code2, accentClass: 'text-lime-600 dark:text-lime-400' },
  { subject: 'General Reading', icon: BookOpen, accentClass: 'text-pink-600 dark:text-pink-400' },
]

/**
 * Page 13 — Editorial, book-centric Student Dashboard featuring Top 10 vibrant ranked picks,
 * Continue Reading, Discover Subjects, and right-hand smart recommendations + AI Assistant rail.
 */
export function StudentDashboardPage() {
  const navigate = useNavigate()
  const carouselRef = useRef<HTMLDivElement | null>(null)
  const [activeSlideIndex, setActiveSlideIndex] = useState(0)

  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const students = useLibraryStore((state) => state.students)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const authProfile = useAuthStore((state) => state.profile)
  const authStudentProfile = useAuthStore((state) => state.studentProfile)
  const favorites = useLibraryStore((state) => state.favorites)
  const recentlyViewedIds = useLibraryStore((state) => state.recentlyViewedIds)
  const transactions = useLibraryStore((state) => state.transactions)
  const reservations = useLibraryStore((state) => state.reservations)
  const renewalRequests = useLibraryStore((state) => state.renewalRequests)
  const settings = useLibraryStore((state) => state.settings)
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
  const paginationDots = [0, 1, 2, 3]

  const activeBorrowings = transactions.filter(
    (t) => t.studentId === activeStudentId && t.status !== 'returned',
  )
  const activeReservations = reservations.filter(
    (r) =>
      r.studentId === activeStudentId &&
      (r.status === 'pending' || r.status === 'approved' || r.status === 'ready'),
  )
  const myPendingRenewals = renewalRequests.filter(
    (rr) => rr.studentId === activeStudentId && rr.status === 'pending',
  )
  const dailyFine = settings.dailyOverdueFineInr ?? 0
  const borrowCap = Math.min(settings.maxBorrowLimit || 3, 3)
  const nextDueLoan =
    [...activeBorrowings].sort((a, b) => a.dueAt.localeCompare(b.dueAt))[0] ?? null
  const recentBooks = recentlyViewedIds
    .map((id) => books.find((b) => b.id === id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b))
    .slice(0, 4)

  useEffect(() => {
    const el = carouselRef.current
    if (!el) return
    const onScroll = () => {
      const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth)
      const ratio = el.scrollLeft / maxScroll
      setActiveSlideIndex(Math.min(3, Math.round(ratio * 3)))
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  const scrollCarousel = (direction: -1 | 1) => {
    const el = carouselRef.current
    if (!el) return
    el.scrollBy({ left: direction * 360, behavior: 'smooth' })
  }

  const jumpToDot = (dotIdx: number) => {
    const el = carouselRef.current
    if (!el) return
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
    el.scrollTo({ left: (dotIdx / 3) * maxScroll, behavior: 'smooth' })
    setActiveSlideIndex(dotIdx)
  }

  const handleCarouselKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      scrollCarousel(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      scrollCarousel(-1)
    }
  }

  return (
    <div className="space-y-6">
      {/* Contextual Dashboard Sub-Navigation (Overview / Continue Reading / Discover Collections) */}
      <DashboardSubNav />

      {/* Personalized Welcome Banner — Photorealistic Forest Green Library Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[#1E4F3D] bg-[#0B3528] px-6 py-6 text-[#F5EDDF] shadow-[var(--is-shadow-md)] sm:px-8 sm:py-7">
        <img
          src="/images/welcome-library-banner.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-55 select-none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B3528] via-[#0B3528]/85 to-[#0B3528]/40"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-xl space-y-1">
            <p className="text-xs font-semibold tracking-wider text-[#E1B86A] uppercase">
              My Dashboard ·{' '}
              {authStudentProfile?.department ?? activeStudent?.department ?? 'Academic Library'}
            </p>
            <h1 className="font-[family-name:var(--font-editorial)] text-2xl font-bold tracking-tight text-[#F5EDDF] sm:text-3xl">
              Welcome back,{' '}
              {(authProfile?.full_name ?? activeStudent?.name ?? 'Student').split(' ')[0]}
            </h1>
            <p className="text-xs text-[#D4DFD5] sm:text-sm">
              Discover curated titles, track active reading progress, and navigate straight to your
              shelf.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/explore">
              <Button
                variant="outline"
                size="sm"
                className="border-[#D4A64F]/50 bg-[#0B3528]/70 text-[#F5EDDF] backdrop-blur-xs hover:border-[#E1B86A] hover:bg-[#124B39]"
              >
                <QrCode className="h-4 w-4 text-[#E1B86A]" aria-hidden="true" />
                <span>Explore &amp; Scan QR</span>
              </Button>
            </Link>
            <Link to="/navigate">
              <Button variant="secondary" size="sm">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>3D Navigator</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Live Student Borrowing & Deadline Bento Strip */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <BentoCard index={0} className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Borrowing Capacity</span>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--is-text)]">
            <AnimatedCounter value={activeBorrowings.length} />{' '}
            <span className="text-sm font-medium text-[var(--is-text-muted)]">
              / {borrowCap} active
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--is-text-muted)]">
            {settings.defaultLoanDays || 14}-day period · ₹{dailyFine}/day overdue fine
          </p>
        </BentoCard>

        <BentoCard index={1} className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Next Return Deadline</span>
          <p className="mt-1 font-display text-lg font-bold text-brand-teal">
            {nextDueLoan ? nextDueLoan.dueAt : 'No active loans'}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--is-text-muted)]">
            {nextDueLoan
              ? (() => {
                  const m = computeLoanMetrics(nextDueLoan, dailyFine)
                  return m.effectiveStatus === 'overdue'
                    ? `${m.overdueDays} day(s) overdue`
                    : `${m.daysRemaining} day(s) remaining`
                })()
              : 'Auto reminders at 5d, 1d & due date'}
          </p>
        </BentoCard>

        <BentoCard index={2} className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Active Reservations</span>
          <p className="mt-1 font-display text-2xl font-bold text-brand-warning">
            <AnimatedCounter value={activeReservations.length} />
          </p>
          <Link
            to="/student/library?tab=reservations"
            className="mt-0.5 inline-block text-[11px] font-semibold text-brand-blue hover:underline dark:text-[#E1B86A]"
          >
            Track pickup holds →
          </Link>
        </BentoCard>

        <BentoCard index={3} className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Renewal Requests</span>
          <p className="mt-1 font-display text-2xl font-bold text-[#D4A64F]">
            <AnimatedCounter value={myPendingRenewals.length} />
          </p>
          <Link
            to="/student/library"
            className="mt-0.5 inline-block text-[11px] font-semibold text-brand-blue hover:underline dark:text-[#E1B86A]"
          >
            Request or view renewals →
          </Link>
        </BentoCard>
      </div>

      {/* Main Split: Book-Centric Center + Dedicated Right-Hand Recommendation Panel */}
      <div className="grid gap-7 xl:grid-cols-12">
        {/* Main Book Discovery Column */}
        <div className="min-w-0 space-y-8 xl:col-span-8">
          {/* Top 10 Personalized Book Picks — Editorial Carousel */}
          <section aria-labelledby="top-10-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="top-10-heading"
                  className="font-display text-xl font-bold text-[var(--is-text)]"
                >
                  Top 10 Personalized Book Picks
                </h2>
                <p className="text-xs text-[var(--is-text-muted)]">
                  Curated for your{' '}
                  {(activeStudent?.interests ?? ['Programming', 'Algorithms'])
                    .slice(0, 3)
                    .join(', ')}{' '}
                  interests
                </p>
              </div>

              <div className="flex items-center gap-3">
                {/* Pagination Dots */}
                <div
                  className="hidden items-center gap-1.5 sm:flex"
                  role="tablist"
                  aria-label="Carousel pages"
                >
                  {paginationDots.map((dot) => (
                    <button
                      key={dot}
                      type="button"
                      role="tab"
                      aria-selected={activeSlideIndex === dot}
                      aria-label={`Carousel group ${dot + 1}`}
                      onClick={() => jumpToDot(dot)}
                      className={cn(
                        'h-2 cursor-pointer rounded-full transition-all',
                        activeSlideIndex === dot
                          ? 'w-5 bg-[#0B3528] dark:bg-[#E1B86A]'
                          : 'w-2 bg-[var(--is-border-strong)] hover:bg-[var(--is-text-muted)]',
                      )}
                    />
                  ))}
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
            </div>

            <div
              ref={carouselRef}
              tabIndex={0}
              onKeyDown={handleCarouselKeyDown}
              aria-label="Top 10 personalized book picks carousel (use left and right arrows to scroll)"
              className="scrollbar-none flex w-full max-w-full gap-4 overflow-x-auto px-1 pt-3 pb-4 snap-x snap-mandatory focus-visible:rounded-2xl sm:gap-5"
            >
              {top10Picks.map((item, idx) => {
                const isFav = favorites.includes(item.book.id)
                const rack = item.availability.primaryRack
                const rankStyle = RANK_STYLES[idx % RANK_STYLES.length]
                const isTwoDigit = idx === 9
                return (
                  <article
                    key={item.book.id}
                    className={cn(
                      'group relative flex shrink-0 snap-start flex-col',
                      isTwoDigit ? 'w-52 sm:w-56' : 'w-44 sm:w-48',
                    )}
                  >
                    {/* Editorial Cover + Oversized 130-180px Colorful Rank Numeral */}
                    <div
                      className={cn(
                        'relative flex items-end pt-2',
                        isTwoDigit ? 'pl-18 sm:pl-20' : 'pl-12 sm:pl-14',
                      )}
                    >
                      <span
                        aria-label={`Rank ${idx + 1}`}
                        style={{ color: rankStyle.numeral }}
                        className={cn(
                          'pointer-events-none absolute bottom-0 left-0 z-0 font-display leading-[0.74] font-black select-none drop-shadow-[0_4px_12px_rgba(11,53,40,0.22)]',
                          isTwoDigit
                            ? 'text-[118px] tracking-[-0.09em] sm:text-[146px]'
                            : 'text-[142px] tracking-tighter sm:text-[176px]',
                        )}
                      >
                        {idx + 1}
                      </span>

                      <div className="relative z-10 w-full">
                        <Link to={`/books/${item.book.id}`} className="block">
                          <BookCover
                            title={item.book.title}
                            author={item.book.author}
                            subject={item.book.subject}
                            callNumber={item.book.callNumber}
                            coverUrl={item.book.coverUrl}
                            motif={item.book.coverMotif}
                            accent={rankStyle.coverAccent}
                            secondary={rankStyle.coverSecondary}
                            size="md"
                            className="shadow-[0_18px_36px_-10px_rgba(15,23,42,0.52),0_6px_14px_-4px_rgba(15,23,42,0.22)] transition-transform duration-200 group-hover:-translate-y-1.5"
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
                          aria-label={
                            isFav
                              ? `Remove ${item.book.title} from favorites`
                              : `Bookmark ${item.book.title}`
                          }
                          className="absolute top-2 right-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-slate-950/70 text-white backdrop-blur-xs transition-transform hover:scale-105"
                        >
                          <Heart
                            className={cn(
                              'h-3.5 w-3.5',
                              isFav ? 'fill-rose-400 text-rose-400' : 'text-white',
                            )}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    {/* Compact Metadata Under Cover */}
                    <div
                      className={cn(
                        'mt-2.5 space-y-0.5',
                        isTwoDigit ? 'pl-16 sm:pl-18' : 'pl-11 sm:pl-12',
                      )}
                    >
                      <Link to={`/books/${item.book.id}`}>
                        <h3 className="line-clamp-1 font-display text-sm font-bold text-[var(--is-text)] group-hover:text-brand-blue dark:group-hover:text-brand-cyan">
                          {item.book.title}
                        </h3>
                      </Link>
                      <p className="truncate text-xs text-[var(--is-text-muted)]">
                        {item.book.author}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 font-semibold',
                            item.availability.availableCopies > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400',
                          )}
                        >
                          <span
                            className={cn(
                              'h-1.5 w-1.5 rounded-full',
                              item.availability.availableCopies > 0
                                ? 'bg-emerald-500'
                                : 'bg-amber-500',
                            )}
                          />
                          {item.availability.availableCopies > 0
                            ? `${item.availability.availableCopies} free`
                            : 'Waitlist'}
                        </span>

                        {rack ? (
                          <button
                            type="button"
                            onClick={() => {
                              setNavigationTarget(
                                item.book.id,
                                item.availability.primaryCopy?.id ?? null,
                              )
                              navigate(`/navigate?bookId=${item.book.id}`)
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 font-semibold text-brand-blue hover:underline dark:text-brand-cyan"
                          >
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            <span>
                              {rack.code}·S{item.availability.primaryCopy?.shelfNumber ?? 1}
                            </span>
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          {/* Continue Reading */}
          <section aria-labelledby="continue-reading-heading" className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2
                id="continue-reading-heading"
                className="font-display text-lg font-bold text-[var(--is-text)]"
              >
                Continue Reading
              </h2>
              <Link
                to="/student/dashboard/reading"
                className="text-xs font-semibold text-brand-blue hover:underline dark:text-brand-cyan"
              >
                Open Editorial Reading View →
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
                        coverUrl={book.coverUrl}
                        motif={book.coverMotif}
                        accent={book.coverAccent}
                        secondary={book.coverSecondary}
                        size="sm"
                      />
                    </Link>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/books/${book.id}`} className="min-w-0">
                          <h3 className="truncate font-display text-sm font-bold text-[var(--is-text)]">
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

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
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
                          Resume Reading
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
                            Rack {avail.primaryRack.code}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          </section>

          {/* Discover Subjects with Tasteful Icons */}
          <section aria-labelledby="discover-subjects-heading" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2
                id="discover-subjects-heading"
                className="font-display text-lg font-bold text-[var(--is-text)]"
              >
                Discover Subjects
              </h2>
              <Link
                to="/student/dashboard/collections"
                className="text-xs font-semibold text-brand-blue hover:underline dark:text-brand-cyan"
              >
                Browse Collections →
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {DISCOVER_SUBJECTS.map((entry) => {
                const Icon = entry.icon
                return (
                  <Link
                    key={entry.subject}
                    to={`/explore?subject=${encodeURIComponent(entry.subject)}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)] px-3 py-2 text-xs font-semibold text-[var(--is-text-secondary)] shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand-blue hover:text-[var(--is-text)] dark:hover:border-brand-cyan"
                  >
                    <Icon
                      className={cn('h-3.5 w-3.5 shrink-0', entry.accentClass)}
                      aria-hidden="true"
                    />
                    <span>{entry.subject}</span>
                  </Link>
                )
              })}
            </div>
          </section>

          {/* Recently Viewed Books */}
          <section aria-labelledby="recent-viewed-heading" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2
                id="recent-viewed-heading"
                className="font-display text-lg font-bold text-[var(--is-text)]"
              >
                Recently Viewed Books
              </h2>
              <Link
                to="/student/library?tab=favorites"
                className="text-xs font-semibold text-brand-blue hover:underline dark:text-brand-cyan"
              >
                Saved ({favorites.length}) →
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
                        coverUrl={book.coverUrl}
                        motif={book.coverMotif}
                        accent={book.coverAccent}
                        secondary={book.coverSecondary}
                        size="xs"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-display text-xs font-bold text-[var(--is-text)]">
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

        {/* Dedicated Right-Hand Smart Recommendation Panel */}
        <aside className="min-w-0 space-y-4 xl:col-span-4">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="h-4 w-4 text-brand-blue dark:text-brand-cyan"
                  aria-hidden="true"
                />
                <h2 className="font-display text-base font-bold text-[var(--is-text)]">
                  Smart Recommendations
                </h2>
              </div>
              <Link
                to="/student/recommendations"
                className="text-xs font-semibold text-brand-blue hover:underline dark:text-brand-cyan"
              >
                View all
              </Link>
            </div>

            <div className="space-y-2.5">
              {rightRailPicks.map((rec) => (
                <div
                  key={rec.book.id}
                  className="flex gap-3 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3 transition-colors hover:border-[var(--is-border-strong)]"
                >
                  <Link to={`/books/${rec.book.id}`} className="shrink-0">
                    <BookCover
                      title={rec.book.title}
                      author={rec.book.author}
                      subject={rec.book.subject}
                      coverUrl={rec.book.coverUrl}
                      motif={rec.book.coverMotif}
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
                    <div className="flex items-center justify-between pt-0.5 text-[11px]">
                      <Badge variant={rec.availability.availableCopies > 0 ? 'success' : 'warning'}>
                        {rec.availability.availableCopies > 0
                          ? `${rec.availability.availableCopies} available`
                          : 'Waitlist'}
                      </Badge>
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
              ))}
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
                to="/student/library?tab=reservations"
                className="text-xs font-semibold text-brand-blue hover:underline dark:text-[#E1B86A]"
              >
                Manage
              </Link>
            </div>
            {activeReservations.length === 0 ? (
              <p className="text-xs text-[var(--is-text-muted)]">No active reservations.</p>
            ) : (
              <div className="space-y-2">
                {activeReservations.slice(0, 2).map((res) => {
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

          {/* Interactive Upcoming Return & Reminder Calendar */}
          <InteractiveLibraryCalendar
            title="Upcoming Return & Reminder Calendar"
            transactions={activeBorrowings}
            books={books}
            dailyFineInr={dailyFine}
          />

          {/* Quick Shortcuts + AI Assistant */}
          <div className="grid grid-cols-2 gap-2.5">
            <Link to="/navigate">
              <Card interactive className="flex items-center gap-2.5 p-3.5">
                <Compass className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                <span className="text-xs font-semibold text-[var(--is-text)]">3D Navigation</span>
              </Card>
            </Link>
            <Link to="/explore">
              <Card interactive className="flex items-center gap-2.5 p-3.5">
                <QrCode
                  className="h-4 w-4 text-brand-blue dark:text-[#E1B86A]"
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-[var(--is-text)]">
                  Explore &amp; QR
                </span>
              </Card>
            </Link>
          </div>

          <Link to="/assistant" className="block">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand-cyan/35 bg-brand-navy p-4 text-white shadow-[var(--is-shadow-md)] transition-transform hover:-translate-y-0.5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-cyan/15 text-brand-cyan">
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
        </aside>
      </div>
    </div>
  )
}
