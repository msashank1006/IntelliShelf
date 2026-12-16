import { useMemo, useState } from 'react'
import { Filter, LayoutGrid, List, QrCode, Search, Sparkles, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Container, PageHeader } from '@/components/layout'
import { QuickQRScannerModal } from '@/components/qr/QuickQRScannerModal'
import { Badge, BookCover, Button, EmptyState, Select } from '@/components/ui'
import { ALL_SUBJECTS } from '@/data/books'
import { BookCard } from '@/features/books/BookCard'
import {
  buildContentRecommendations,
  filterAndSortBooks,
  type BookFilterCriteria,
} from '@/features/books/catalogUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import type { BookDifficulty, SubjectCategory } from '@/types/library'

const PAGE_SIZE = 12

/**
 * Page 2 — Explore Books catalog with search, suggestions, multi-facet filters, sorting, view modes, and pagination.
 */
export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const students = useLibraryStore((state) => state.students)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const favorites = useLibraryStore((state) => state.favorites)
  const recentlyViewedIds = useLibraryStore((state) => state.recentlyViewedIds)
  const recentSearches = useLibraryStore((state) => state.recentSearches)
  const recordSearch = useLibraryStore((state) => state.recordSearch)

  const activeStudent = students.find((s) => s.id === activeStudentId) ?? students[0]

  const personalizedPicks = useMemo(
    () =>
      buildContentRecommendations({
        books,
        copies,
        layout,
        student: activeStudent,
        favoriteIds: favorites,
        recentlyViewedIds,
        limit: 4,
      }),
    [books, copies, layout, activeStudent, favorites, recentlyViewedIds],
  )

  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  const [subject, setSubject] = useState<SubjectCategory | 'All'>(
    () => (searchParams.get('subject') as SubjectCategory | null) ?? 'All',
  )
  const [category, setCategory] = useState<string>('All')
  const [difficulty, setDifficulty] = useState<BookDifficulty | 'All'>('All')
  const [availability, setAvailability] = useState<'all' | 'available' | 'unavailable'>('all')
  const [floorId, setFloorId] = useState<string>('All')
  const [sortBy, setSortBy] = useState<BookFilterCriteria['sortBy']>('relevance')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [page, setPage] = useState(1)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [qrModalOpen, setQrModalOpen] = useState(false)

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(books.map((b) => b.category)))],
    [books],
  )

  const filteredBooks = useMemo(
    () =>
      filterAndSortBooks(books, copies, layout, {
        query,
        category,
        subject,
        difficulty,
        availability,
        floorId,
        sortBy,
      }),
    [books, copies, layout, query, category, subject, difficulty, availability, floorId, sortBy],
  )

  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedBooks = filteredBooks.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const suggestions = useMemo(() => {
    const q = query.trim()
    if (!q || q.length < 2) return []
    return filterAndSortBooks(books, copies, layout, { query: q }).slice(0, 5)
  }, [books, copies, layout, query])

  const clearAllFilters = () => {
    setQuery('')
    setSubject('All')
    setCategory('All')
    setDifficulty('All')
    setAvailability('all')
    setFloorId('All')
    setSortBy('relevance')
    setPage(1)
    setSearchParams({})
  }

  const handleApplyQuery = (nextQuery: string) => {
    setQuery(nextQuery)
    setPage(1)
    if (nextQuery.trim()) {
      recordSearch(nextQuery)
    }
    setShowSuggestions(false)
  }

  const filterPanel = (
    <div className="space-y-4">
      <Select
        label="Subject"
        value={subject}
        onChange={(e) => {
          setSubject(e.target.value as SubjectCategory | 'All')
          setPage(1)
        }}
      >
        <option value="All">All Subjects ({ALL_SUBJECTS.length})</option>
        {ALL_SUBJECTS.map((sub) => (
          <option key={sub} value={sub}>
            {sub}
          </option>
        ))}
      </Select>

      <Select
        label="Category"
        value={category}
        onChange={(e) => {
          setCategory(e.target.value)
          setPage(1)
        }}
      >
        {categories.map((cat) => (
          <option key={cat} value={cat}>
            {cat === 'All' ? 'All Categories' : cat}
          </option>
        ))}
      </Select>

      <Select
        label="Learning Level"
        value={difficulty}
        onChange={(e) => {
          setDifficulty(e.target.value as BookDifficulty | 'All')
          setPage(1)
        }}
      >
        <option value="All">All Levels</option>
        <option value="Beginner">Beginner</option>
        <option value="Intermediate">Intermediate</option>
        <option value="Advanced">Advanced</option>
      </Select>

      <Select
        label="Availability"
        value={availability}
        onChange={(e) => {
          setAvailability(e.target.value as 'all' | 'available' | 'unavailable')
          setPage(1)
        }}
      >
        <option value="all">All Statuses</option>
        <option value="available">Available on Shelf</option>
        <option value="unavailable">Currently Unavailable</option>
      </Select>

      {layout.floors.length > 1 ? (
        <Select
          label="Library Floor"
          value={floorId}
          onChange={(e) => {
            setFloorId(e.target.value)
            setPage(1)
          }}
        >
          <option value="All">All Floors</option>
          {layout.floors.map((floor) => (
            <option key={floor.id} value={floor.id}>
              {floor.name}
            </option>
          ))}
        </Select>
      ) : null}

      <Button variant="outline" size="sm" className="w-full" onClick={clearAllFilters}>
        <X className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Clear Filters</span>
      </Button>
    </div>
  )

  return (
    <Container size="xl" className="space-y-8">
      <PageHeader
        badge="Library Catalog"
        badgeVariant="teal"
        title="Explore Books"
        description="Search across the library inventory by title, author, subject, ISBN, or topic keyword, scan book or shelf QR codes, and launch 3D rack navigation directly."
        actions={
          <Button variant="outline" size="sm" onClick={() => setQrModalOpen(true)}>
            <QrCode className="h-4 w-4 text-[#D4A64F]" aria-hidden="true" />
            <span>Scan Book / Shelf QR</span>
          </Button>
        }
      />

      {/* Search & Controls Bar */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--is-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
                setShowSuggestions(true)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleApplyQuery(query)
                }
              }}
              placeholder="Search title, author, subject, ISBN, or call number..."
              aria-label="Search books"
              className="h-11 w-full rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)] pr-4 pl-10 text-sm text-[var(--is-text)] placeholder:text-[var(--is-text-muted)] focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-[var(--is-ring)]"
            />
            {showSuggestions && suggestions.length > 0 ? (
              <div className="absolute z-20 mt-1.5 w-full rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)] p-1.5 shadow-[var(--is-shadow-md)]">
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onMouseDown={() => handleApplyQuery(s.title)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--is-surface-muted)]"
                  >
                    <span className="truncate font-medium text-[var(--is-text)]">{s.title}</span>
                    <span className="ml-2 shrink-0 text-xs text-[var(--is-text-muted)]">
                      {s.subject}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Sort books"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as BookFilterCriteria['sortBy'])}
              className="w-44"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="availability">Sort: Most Available</option>
              <option value="title-asc">Sort: Title (A–Z)</option>
              <option value="title-desc">Sort: Title (Z–A)</option>
            </Select>

            <div className="inline-flex rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)] p-1">
              <button
                type="button"
                aria-label="Grid view"
                aria-pressed={view === 'grid'}
                onClick={() => setView('grid')}
                className={`cursor-pointer rounded-lg p-2 ${view === 'grid' ? 'bg-[var(--is-surface-muted)] text-[var(--is-text)]' : 'text-[var(--is-text-muted)]'}`}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="List view"
                aria-pressed={view === 'list'}
                onClick={() => setView('list')}
                className={`cursor-pointer rounded-lg p-2 ${view === 'list' ? 'bg-[var(--is-surface-muted)] text-[var(--is-text)]' : 'text-[var(--is-text-muted)]'}`}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <Button
              variant="outline"
              size="md"
              className="lg:hidden"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
            >
              <Filter className="h-4 w-4" aria-hidden="true" />
              <span>Filters</span>
            </Button>
          </div>
        </div>

        {/* Recent Searches */}
        {recentSearches.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--is-text-muted)]">Recent:</span>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => handleApplyQuery(term)}
                className="cursor-pointer rounded-full border border-[var(--is-border)] bg-[var(--is-surface)] px-2.5 py-1 text-xs text-[var(--is-text-secondary)] hover:border-brand-blue"
              >
                {term}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Integrated Personalized Recommendations Strip */}
      {!query && subject === 'All' && activeStudent && personalizedPicks.length > 0 ? (
        <section
          aria-label="Personalized recommendations"
          className="rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface-soft)] p-4"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-brand-blue dark:text-brand-cyan"
                aria-hidden="true"
              />
              <h2 className="font-display text-sm font-bold text-[var(--is-text)]">
                Recommended for {(activeStudent?.name ?? 'You').split(' ')[0]}
              </h2>
            </div>
            <Link
              to="/student/recommendations"
              className="text-xs font-semibold text-brand-blue hover:underline dark:text-brand-cyan"
            >
              View all recommendations →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {personalizedPicks.map((item) => (
              <Link
                key={item.book.id}
                to={`/books/${item.book.id}`}
                className="flex items-center gap-3 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)] p-2.5 transition-colors hover:border-brand-blue"
              >
                <BookCover
                  title={item.book.title}
                  author={item.book.author}
                  subject={item.book.subject}
                  coverUrl={item.book.coverUrl}
                  motif={item.book.coverMotif}
                  accent={item.book.coverAccent}
                  secondary={item.book.coverSecondary}
                  size="xs"
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-xs font-bold text-[var(--is-text)]">
                    {item.book.title}
                  </p>
                  <p className="truncate text-[11px] text-brand-teal">{item.reasons[0]}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {mobileFiltersOpen ? (
        <div className="rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)] p-5 lg:hidden">
          {filterPanel}
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)] p-5 shadow-[var(--is-shadow-sm)]">
            <h2 className="mb-4 font-display text-sm font-semibold text-[var(--is-text)]">
              Catalog Filters
            </h2>
            {filterPanel}
          </div>
        </aside>

        <div className="space-y-6 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--is-text-muted)]">
              Showing <strong className="text-[var(--is-text)]">{filteredBooks.length}</strong>{' '}
              demonstration {filteredBooks.length === 1 ? 'book' : 'books'}
            </p>
            {subject !== 'All' ? <Badge variant="blue">Subject: {subject}</Badge> : null}
          </div>

          {paginatedBooks.length === 0 ? (
            <EmptyState
              title="No matching books found"
              description="Try broadening your search keywords or clearing one or more active filters."
              action={
                <Button variant="primary" size="sm" onClick={clearAllFilters}>
                  Reset All Filters
                </Button>
              }
            />
          ) : view === 'grid' ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {paginatedBooks.map((book) => (
                <BookCard key={book.id} book={book} view="grid" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedBooks.map((book) => (
                <BookCard key={book.id} book={book} view="list" />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <nav
              aria-label="Catalog pagination"
              className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--is-border)] pt-5"
            >
              <span className="text-xs text-[var(--is-text-muted)]">
                Page {safePage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </nav>
          ) : null}
        </div>
      </div>

      <QuickQRScannerModal open={qrModalOpen} onClose={() => setQrModalOpen(false)} />
    </Container>
  )
}
