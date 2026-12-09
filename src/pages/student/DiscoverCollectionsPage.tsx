import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { DashboardSubNav } from '@/components/layout'
import { Badge, BookCover, Button } from '@/components/ui'
import { buildContentRecommendations, getBookAvailability } from '@/features/books/catalogUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { Book, SubjectCategory } from '@/types/library'
import { cn } from '@/utils/cn'

interface EditorialCollection {
  id: string
  title: string
  subtitle: string
  eyebrow: string
  accentHex: string
  bannerTintClass: string
  items: Array<{ book: Book; reason?: string }>
}

function CollectionRow({
  collection,
  onSelectCollection,
  onSelectSpotlight,
}: {
  collection: EditorialCollection
  onSelectCollection: (collection: EditorialCollection) => void
  onSelectSpotlight: (book: Book, collectionTitle: string) => void
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const navigate = useNavigate()

  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const favorites = useLibraryStore((state) => state.favorites)
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const pushToast = useToastStore((state) => state.push)

  const scrollRow = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 480, behavior: 'smooth' })
  }

  return (
    <section aria-labelledby={`col-${collection.id}`} className="space-y-4">
      {/* Artistic Collection Banner Header */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 sm:px-5',
          collection.bannerTintClass,
        )}
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: collection.accentHex }}
          />
          <div>
            <p className="text-[10px] font-bold tracking-[0.16em] uppercase opacity-80">
              {collection.eyebrow}
            </p>
            <h2
              id={`col-${collection.id}`}
              className="font-editorial text-xl font-bold text-[#1A1613] sm:text-2xl dark:text-white"
            >
              {collection.title}
            </h2>
            <p className="text-xs text-[#5E5347] dark:text-slate-300">{collection.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSelectCollection(collection)}
            className="text-xs font-semibold"
          >
            <span>View Collection ({collection.items.length})</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={() => scrollRow(-1)}
              aria-label={`Scroll ${collection.title} left`}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#DDD1BE] bg-white/90 text-[#1E1B18] shadow-xs hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollRow(1)}
              aria-label={`Scroll ${collection.title} right`}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#DDD1BE] bg-white/90 text-[#1E1B18] shadow-xs hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Collection Book Carousel (hidden native scrollbar) */}
      <div
        ref={scrollRef}
        className="scrollbar-none flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
      >
        {collection.items.map(({ book, reason }) => {
          const avail = getBookAvailability(book.id, copies, layout)
          const isFav = favorites.includes(book.id)

          return (
            <article
              key={`${collection.id}-${book.id}`}
              className="group flex w-44 shrink-0 snap-start flex-col justify-between rounded-2xl border border-[#EAE0CF] bg-[#FFFDF9] p-3 shadow-[0_8px_20px_-12px_rgba(24,20,16,0.2)] transition-all hover:-translate-y-0.5 hover:shadow-md sm:w-48 dark:border-slate-800 dark:bg-[#111A2E]"
            >
              <div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => onSelectSpotlight(book, collection.title)}
                    aria-label={`Preview ${book.title} in spotlight`}
                    className="block w-full cursor-pointer text-left focus-visible:outline-none"
                  >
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
                      className="rounded-xl shadow-md transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleFavorite(book.id)
                      pushToast({
                        title: isFav ? 'Removed from Favorites' : 'Added to Favorites',
                        description: book.title,
                        tone: 'info',
                      })
                    }}
                    aria-label={
                      isFav ? `Remove ${book.title} from favorites` : `Favorite ${book.title}`
                    }
                    className="absolute top-2 right-2 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-slate-950/75 text-white backdrop-blur-xs transition hover:scale-110"
                  >
                    <Heart
                      className={cn('h-3.5 w-3.5', isFav ? 'fill-rose-500 text-rose-500' : '')}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div className="mt-3 space-y-1">
                  <Link
                    to={`/books/${book.id}`}
                    className="block truncate font-display text-xs font-bold text-[#1A1613] hover:text-[#C25943] dark:text-white dark:hover:text-brand-cyan"
                  >
                    {book.title}
                  </Link>
                  <p className="truncate text-[11px] text-[#6C6257] dark:text-slate-400">
                    {book.author}
                  </p>
                  {reason ? (
                    <p className="line-clamp-2 pt-0.5 text-[10px] font-medium text-[#9F432F] dark:text-amber-300">
                      {reason}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 space-y-2 border-t border-[#F0E8DA] pt-2 dark:border-slate-800">
                <div className="flex items-center justify-between text-[10px] font-semibold">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1',
                      avail.availableCopies > 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400',
                    )}
                  >
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        avail.availableCopies > 0 ? 'bg-emerald-500' : 'bg-amber-500',
                      )}
                    />
                    {avail.availableCopies > 0 ? `${avail.availableCopies} free` : 'Waitlist'}
                  </span>
                  {avail.primaryRack ? (
                    <span className="inline-flex items-center gap-0.5 text-[#5E5347] dark:text-slate-300">
                      <MapPin className="h-3 w-3 text-[#C25943]" aria-hidden="true" />
                      {avail.primaryRack.code}·S{avail.primaryCopy?.shelfNumber ?? 1}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5">
                  <Link to={`/books/${book.id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="h-7 w-full text-[11px]">
                      Details
                    </Button>
                  </Link>
                  {avail.primaryRack && avail.primaryCopy ? (
                    <Button
                      variant="primary"
                      size="sm"
                      aria-label={`Navigate to ${book.title}`}
                      onClick={() => {
                        setNavigationTarget(book.id, avail.primaryCopy?.id ?? null)
                        navigate(`/navigate?bookId=${book.id}`)
                      }}
                      className="h-7 px-2.5 text-[11px]"
                    >
                      <Compass className="h-3 w-3" aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

/**
 * Dashboard Subpage — Artistic Discover Collections (/student/dashboard/collections).
 * Warm cream/ivory book discovery gallery showcasing 10 catalog-grounded collections,
 * cover-inspired spotlight colors, search/subject filtering, and direct 3D navigation.
 */
export function DiscoverCollectionsPage() {
  const navigate = useNavigate()

  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const students = useLibraryStore((state) => state.students)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const favorites = useLibraryStore((state) => state.favorites)
  const recentlyViewedIds = useLibraryStore((state) => state.recentlyViewedIds)
  const transactions = useLibraryStore((state) => state.transactions)
  const reservations = useLibraryStore((state) => state.reservations)
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const pushToast = useToastStore((state) => state.push)

  const activeStudent = students.find((s) => s.id === activeStudentId) ?? students[0]

  const [query, setQuery] = useState('')
  const [selectedSubject, setSelectedSubject] = useState<SubjectCategory | 'All'>('All')
  const [focusedCollectionId, setFocusedCollectionId] = useState<string | null>(null)
  const [spotlightState, setSpotlightState] = useState<{
    book: Book
    collectionTitle: string
  } | null>(null)

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(books.map((b) => b.subject)))
    return unique.sort((a, b) => a.localeCompare(b))
  }, [books])

  const allCollections = useMemo<EditorialCollection[]>(() => {
    const recommendations = buildContentRecommendations({
      books,
      copies,
      layout,
      student: activeStudent,
      favoriteIds: favorites,
      recentlyViewedIds,
      limit: 12,
    })

    // Demand counts computed strictly from demonstration transactions + reservations + recent views
    const demandScore = new Map<string, number>()
    for (const txn of transactions) {
      demandScore.set(txn.bookId, (demandScore.get(txn.bookId) ?? 0) + 3)
    }
    for (const res of reservations) {
      demandScore.set(res.bookId, (demandScore.get(res.bookId) ?? 0) + 2)
    }
    recentlyViewedIds.forEach((id, idx) => {
      demandScore.set(id, (demandScore.get(id) ?? 0) + Math.max(1, 5 - idx))
    })

    const trendingBooks = [...books]
      .sort((a, b) => (demandScore.get(b.id) ?? 0) - (demandScore.get(a.id) ?? 0))
      .slice(0, 10)
      .map((book) => ({ book }))

    const newArrivals = [...books]
      .sort((a, b) => (b.publicationYear ?? 2000) - (a.publicationYear ?? 2000))
      .slice(0, 10)
      .map((book) => ({
        book,
        reason: book.publicationYear ? `${book.publicationYear} Edition` : 'Catalog Addition',
      }))

    const beginnerBooks = books
      .filter((b) => b.difficulty === 'Beginner')
      .slice(0, 12)
      .map((book) => ({ book, reason: 'Accessible foundation guide' }))

    const gateSubjects = new Set<SubjectCategory>([
      'Algorithms',
      'Data Structures',
      'Operating Systems',
      'DBMS',
      'Computer Networks',
      'Engineering Mathematics',
    ])
    const gateBooks = books
      .filter((b) => gateSubjects.has(b.subject))
      .slice(0, 12)
      .map((book) => ({ book, reason: `Core syllabus · ${book.subject}` }))

    const techSubjects = new Set<SubjectCategory>([
      'Programming',
      'Java',
      'Python',
      'Web Development',
      'Software Engineering',
      'Cloud Computing',
    ])
    const techBooks = books
      .filter((b) => techSubjects.has(b.subject))
      .slice(0, 12)
      .map((book) => ({ book }))

    const aiSubjects = new Set<SubjectCategory>([
      'Artificial Intelligence',
      'Machine Learning',
      'Cybersecurity',
    ])
    const aiBooks = books
      .filter((b) => aiSubjects.has(b.subject))
      .slice(0, 12)
      .map((book) => ({ book }))

    const engSubjects = new Set<SubjectCategory>(['Engineering Mathematics', 'Electronics'])
    const engBooks = books
      .filter((b) => engSubjects.has(b.subject))
      .slice(0, 12)
      .map((book) => ({ book }))

    const generalBooks = books
      .filter((b) => b.subject === 'General Reading')
      .map((book) => ({ book, reason: 'Ideas, design & scientific thinking' }))

    const borrowedSet = new Set(transactions.map((t) => t.bookId))
    const hiddenGems = books
      .filter(
        (b) =>
          !borrowedSet.has(b.id) &&
          (b.difficulty === 'Advanced' || b.difficulty === 'Intermediate') &&
          getBookAvailability(b.id, copies, layout).availableCopies > 0,
      )
      .slice(4, 16)
      .map((book) => ({ book, reason: `Available now in ${book.subject}` }))

    return [
      {
        id: 'handpicked',
        title: 'Handpicked for You',
        eyebrow: 'Personalized Selection · Demonstration',
        subtitle: `Tailored to your ${(activeStudent?.interests ?? ['Programming', 'Algorithms']).slice(0, 3).join(', ')} profile and saved titles.`,
        accentHex: '#D95F43',
        bannerTintClass:
          'border-[#F0D6CE] bg-[#FDF1ED] dark:border-rose-900/40 dark:bg-rose-950/20',
        items: recommendations.map((r) => ({ book: r.book, reason: r.reasons[0] })),
      },
      {
        id: 'trending',
        title: 'Trending in Your Library',
        eyebrow: 'Active Catalog Activity',
        subtitle: 'Most borrowed, reserved, and recently explored shelf editions.',
        accentHex: '#D97706',
        bannerTintClass:
          'border-[#EFE0BE] bg-[#FDF7E8] dark:border-amber-900/40 dark:bg-amber-950/20',
        items: trendingBooks,
      },
      {
        id: 'new-arrivals',
        title: 'New Arrivals',
        eyebrow: 'Recent Publications',
        subtitle: 'Latest edition acquisitions shelved across computer science and engineering.',
        accentHex: '#0D9488',
        bannerTintClass:
          'border-[#C8EAE5] bg-[#EEF9F7] dark:border-teal-900/40 dark:bg-teal-950/20',
        items: newArrivals,
      },
      {
        id: 'beginner',
        title: 'Beginner-Friendly Books',
        eyebrow: 'Approachable Foundations',
        subtitle: 'Clear starting points designed for self-paced mastery.',
        accentHex: '#2563EB',
        bannerTintClass:
          'border-[#D3E2FA] bg-[#EFF5FE] dark:border-blue-900/40 dark:bg-blue-950/20',
        items: beginnerBooks,
      },
      {
        id: 'gate-prep',
        title: 'GATE Preparation Collection',
        eyebrow: 'Exam & Systems Mastery',
        subtitle:
          'Authoritative texts covering Algorithms, OS, DBMS, Networks, and Discrete Mathematics.',
        accentHex: '#9F1239',
        bannerTintClass:
          'border-[#F1CFD9] bg-[#FDF0F4] dark:border-pink-900/40 dark:bg-pink-950/20',
        items: gateBooks,
      },
      {
        id: 'programming-tech',
        title: 'Programming and Technology',
        eyebrow: 'Languages & Architecture',
        subtitle: 'Software craftsmanship across Python, Java, Web, Cloud, and modern tooling.',
        accentHex: '#EA580C',
        bannerTintClass:
          'border-[#F5D8C7] bg-[#FEF4EE] dark:border-orange-900/40 dark:bg-orange-950/20',
        items: techBooks,
      },
      {
        id: 'ai-ml',
        title: 'Artificial Intelligence and Machine Learning',
        eyebrow: 'Intelligence & Security',
        subtitle: 'Statistical learning, neural foundations, and defensive systems engineering.',
        accentHex: '#6366F1',
        bannerTintClass:
          'border-[#D8DDF8] bg-[#F2F3FE] dark:border-indigo-900/40 dark:bg-indigo-950/20',
        items: aiBooks,
      },
      {
        id: 'engineering-math',
        title: 'Engineering and Mathematics',
        eyebrow: 'Analytical Core',
        subtitle: 'Applied linear algebra, signal processing, and digital electronics.',
        accentHex: '#059669',
        bannerTintClass:
          'border-[#CBEBDC] bg-[#EEFBF4] dark:border-emerald-900/40 dark:bg-emerald-950/20',
        items: engBooks,
      },
      {
        id: 'literature-general',
        title: 'Literature and General Reading',
        eyebrow: 'Broader Horizons',
        subtitle: 'Thoughtful non-fiction, scientific essays, and design classics.',
        accentHex: '#B45309',
        bannerTintClass:
          'border-[#EAD9BF] bg-[#FAF3E8] dark:border-yellow-900/40 dark:bg-yellow-950/20',
        items: generalBooks,
      },
      {
        id: 'hidden-gems',
        title: 'Hidden Gems',
        eyebrow: 'Ready on Shelf Right Now',
        subtitle: 'Specialized intermediate and advanced references waiting cleanly on racks.',
        accentHex: '#7C3AED',
        bannerTintClass:
          'border-[#E2D6FA] bg-[#F5F0FE] dark:border-violet-900/40 dark:bg-violet-950/20',
        items: hiddenGems,
      },
    ]
  }, [
    activeStudent,
    books,
    copies,
    favorites,
    layout,
    recentlyViewedIds,
    reservations,
    transactions,
  ])

  // Apply Search & Subject Filters — only render collections with >= 1 match
  const visibleCollections = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allCollections
      .map((collection) => ({
        ...collection,
        items: collection.items.filter(({ book }) => {
          if (selectedSubject !== 'All' && book.subject !== selectedSubject) return false
          if (!q) return true
          return [book.title, book.author, book.subject, ...book.topics]
            .join(' ')
            .toLowerCase()
            .includes(q)
        }),
      }))
      .filter((col) => col.items.length > 0)
  }, [allCollections, query, selectedSubject])

  const focusedCollection = focusedCollectionId
    ? (visibleCollections.find((c) => c.id === focusedCollectionId) ?? null)
    : null

  const activeSpotlightBook =
    spotlightState?.book ?? visibleCollections[0]?.items[0]?.book ?? books[0]
  const activeSpotlightLabel =
    spotlightState?.collectionTitle ?? visibleCollections[0]?.title ?? 'Curated Shelf'
  const spotlightAvail = activeSpotlightBook
    ? getBookAvailability(activeSpotlightBook.id, copies, layout)
    : null
  const spotlightFav = activeSpotlightBook ? favorites.includes(activeSpotlightBook.id) : false

  return (
    <div className="space-y-6">
      <DashboardSubNav />

      {/* Warm Artistic Collections Container */}
      <div className="relative overflow-x-clip rounded-3xl border border-[#EAE0CF] bg-[#FBF8F2] p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-[#0A1120]">
        {/* Subtle Warm Editorial Geometric Pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35 dark:opacity-15"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(194,89,67,0.22) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />

        <div className="relative space-y-7">
          {/* Header & Controls */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold tracking-[0.18em] text-[#C25943] uppercase dark:text-amber-400">
                  Artistic Book Discovery · Catalog Collections
                </p>
                <h1 className="font-editorial text-3xl font-bold tracking-tight text-[#1A1613] sm:text-4xl dark:text-white">
                  Discover Curated Collections
                </h1>
                <p className="max-w-2xl text-sm text-[#5E5347] dark:text-slate-300">
                  Browse thematic shelves organized from the live library catalog. Click any book to
                  preview it in the spotlight banner or locate its rack in 3D.
                </p>
              </div>

              <Link to="/explore">
                <Button variant="outline" size="sm">
                  <span>Full Catalog Explorer</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </Link>
            </div>

            {/* Search Input & Subject Filter Bar */}
            <div className="flex flex-col gap-3 rounded-2xl border border-[#E7DCC9] bg-[#FFFDF9]/95 p-3.5 shadow-xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#111A2E]">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#857869] dark:text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter collections by book title, author, subject, or topic..."
                  aria-label="Search collections"
                  className="h-10 w-full rounded-xl border border-[#E5DAC8] bg-[#FAF6EE] pr-3 pl-9 text-sm text-[#1A1613] placeholder:text-[#857869] focus:border-[#C25943] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {(query || selectedSubject !== 'All') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setQuery('')
                    setSelectedSubject('All')
                  }}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </Button>
              )}
            </div>

            {/* Subject Filter Chips */}
            <div
              role="group"
              aria-label="Filter collections by subject"
              className="scrollbar-none flex gap-2 overflow-x-auto pb-1"
            >
              <button
                type="button"
                onClick={() => setSelectedSubject('All')}
                className={cn(
                  'shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  selectedSubject === 'All'
                    ? 'border-[#C25943] bg-[#C25943] text-white dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950'
                    : 'border-[#E2D6C3] bg-[#FFFDF9] text-[#5E5347] hover:border-[#C25943]/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                )}
              >
                All Subjects
              </button>
              {subjects.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedSubject(subj)}
                  className={cn(
                    'shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    selectedSubject === subj
                      ? 'border-[#C25943] bg-[#C25943] text-white dark:border-amber-500 dark:bg-amber-500 dark:text-slate-950'
                      : 'border-[#E2D6C3] bg-[#FFFDF9] text-[#5E5347] hover:border-[#C25943]/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                  )}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Cover-Inspired Editorial Spotlight Banner */}
          {activeSpotlightBook && !focusedCollection ? (
            <section
              aria-label="Featured book spotlight"
              className="relative overflow-hidden rounded-2xl border border-white/25 p-6 text-white shadow-lg sm:p-7"
              style={{
                background: `linear-gradient(125deg, ${activeSpotlightBook.coverAccent} 0%, ${activeSpotlightBook.coverSecondary} 100%)`,
              }}
            >
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
                <BookCover
                  title={activeSpotlightBook.title}
                  author={activeSpotlightBook.author}
                  subject={activeSpotlightBook.subject}
                  callNumber={activeSpotlightBook.callNumber}
                  coverUrl={activeSpotlightBook.coverUrl}
                  motif={activeSpotlightBook.coverMotif}
                  accent={activeSpotlightBook.coverAccent}
                  secondary={activeSpotlightBook.coverSecondary}
                  size="md"
                  className="mx-auto w-32 shrink-0 rounded-xl shadow-[0_22px_36px_-10px_rgba(0,0,0,0.55)] sm:mx-0 sm:w-36"
                />

                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide backdrop-blur-xs">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Spotlight · {activeSpotlightLabel}
                    </span>
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
                      {activeSpotlightBook.subject}
                    </span>
                  </div>

                  <h2 className="font-editorial text-2xl font-bold text-white sm:text-3xl">
                    {activeSpotlightBook.title}
                  </h2>
                  <p className="text-xs font-medium text-white/90 sm:text-sm">
                    {activeSpotlightBook.author}
                    {spotlightAvail?.primaryRack
                      ? ` · Rack ${spotlightAvail.primaryRack.code} · Shelf ${spotlightAvail.primaryCopy?.shelfNumber ?? 1}`
                      : ''}
                  </p>
                  <p className="line-clamp-2 max-w-2xl text-xs leading-relaxed text-white/90 sm:text-sm">
                    {activeSpotlightBook.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link to={`/books/${activeSpotlightBook.id}`}>
                      <Button variant="secondary" size="sm">
                        View Book Details
                      </Button>
                    </Link>
                    {spotlightAvail?.primaryRack && spotlightAvail.primaryCopy ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setNavigationTarget(
                            activeSpotlightBook.id,
                            spotlightAvail.primaryCopy?.id ?? null,
                          )
                          navigate(`/navigate?bookId=${activeSpotlightBook.id}`)
                        }}
                        className="border-white/40 bg-black/20 text-white hover:bg-black/35"
                      >
                        <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Navigate to Rack {spotlightAvail.primaryRack.code}</span>
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        toggleFavorite(activeSpotlightBook.id)
                        pushToast({
                          title: spotlightFav ? 'Removed from Favorites' : 'Saved to Favorites',
                          description: activeSpotlightBook.title,
                          tone: 'info',
                        })
                      }}
                      className="text-white hover:bg-white/15"
                    >
                      <Heart
                        className={cn('h-3.5 w-3.5', spotlightFav ? 'fill-white' : '')}
                        aria-hidden="true"
                      />
                      <span>{spotlightFav ? 'Saved' : 'Save'}</span>
                    </Button>
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          {/* Focused Single Collection View OR All 10 Collection Carousels */}
          {focusedCollection ? (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7DCC9] bg-[#FFFDF9] p-4 dark:border-slate-800 dark:bg-[#111A2E]">
                <div>
                  <p className="text-[10px] font-bold tracking-wider text-[#C25943] uppercase">
                    {focusedCollection.eyebrow}
                  </p>
                  <h2 className="font-editorial text-2xl font-bold text-[#1A1613] dark:text-white">
                    {focusedCollection.title} ({focusedCollection.items.length})
                  </h2>
                  <p className="text-xs text-[#5E5347] dark:text-slate-300">
                    {focusedCollection.subtitle}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setFocusedCollectionId(null)}>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>All Collections</span>
                </Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
                {focusedCollection.items.map(({ book, reason }) => {
                  const avail = getBookAvailability(book.id, copies, layout)
                  const isFav = favorites.includes(book.id)
                  return (
                    <article
                      key={book.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#EAE0CF] bg-[#FFFDF9] p-3.5 shadow-xs dark:border-slate-800 dark:bg-[#111A2E]"
                    >
                      <div>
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
                            className="rounded-xl shadow-md"
                          />
                        </Link>
                        <div className="mt-3 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/books/${book.id}`}
                              className="line-clamp-2 font-display text-xs font-bold text-[#1A1613] hover:text-[#C25943] dark:text-white"
                            >
                              {book.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleFavorite(book.id)}
                              aria-label={`Toggle favorite for ${book.title}`}
                              className="shrink-0 cursor-pointer p-0.5 text-[var(--is-text-muted)]"
                            >
                              <Heart
                                className={cn(
                                  'h-3.5 w-3.5',
                                  isFav ? 'fill-rose-500 text-rose-500' : '',
                                )}
                              />
                            </button>
                          </div>
                          <p className="truncate text-[11px] text-[#6C6257] dark:text-slate-400">
                            {book.author}
                          </p>
                          {reason ? (
                            <p className="text-[10px] font-medium text-[#9F432F] dark:text-amber-300">
                              {reason}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-[#F0E8DA] pt-2.5 text-[11px] dark:border-slate-800">
                        <Badge variant={avail.availableCopies > 0 ? 'success' : 'warning'}>
                          {avail.availableCopies > 0 ? `${avail.availableCopies} free` : 'Waitlist'}
                        </Badge>
                        {avail.primaryRack && avail.primaryCopy ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setNavigationTarget(book.id, avail.primaryCopy?.id ?? null)
                              navigate(`/navigate?bookId=${book.id}`)
                            }}
                            className="h-7 px-2 text-[11px]"
                          >
                            Rack {avail.primaryRack.code}
                          </Button>
                        ) : null}
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          ) : visibleCollections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D9CCB7] bg-[#FFFDF9] p-10 text-center dark:border-slate-700 dark:bg-slate-900/50">
              <p className="font-editorial text-xl font-bold text-[#1A1613] dark:text-white">
                No matching collections found
              </p>
              <p className="mt-1 text-sm text-[#5E5347] dark:text-slate-300">
                Try clearing your search or selecting another subject filter.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => {
                  setQuery('')
                  setSelectedSubject('All')
                }}
              >
                Show All Collections
              </Button>
            </div>
          ) : (
            <div className="space-y-8">
              {visibleCollections.map((collection) => (
                <CollectionRow
                  key={collection.id}
                  collection={collection}
                  onSelectCollection={(col) => setFocusedCollectionId(col.id)}
                  onSelectSpotlight={(book, title) =>
                    setSpotlightState({ book, collectionTitle: title })
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
