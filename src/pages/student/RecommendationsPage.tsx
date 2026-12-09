import { useMemo } from 'react'
import { Compass, Sparkles } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, BookCover, Button, Card } from '@/components/ui'
import { buildContentRecommendations, filterAndSortBooks } from '@/features/books/catalogUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'

/**
 * Page 16 — Content-based recommendation engine explaining why each book matches student interests and availability.
 */
export function RecommendationsPage() {
  const navigate = useNavigate()
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const students = useLibraryStore((state) => state.students)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const favorites = useLibraryStore((state) => state.favorites)
  const recentlyViewedIds = useLibraryStore((state) => state.recentlyViewedIds)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)

  const activeStudent = students.find((s) => s.id === activeStudentId) ?? students[0]

  const topRecommended = useMemo(
    () =>
      buildContentRecommendations({
        books,
        copies,
        layout,
        student: activeStudent,
        favoriteIds: favorites,
        recentlyViewedIds,
        limit: 8,
      }),
    [books, copies, layout, activeStudent, favorites, recentlyViewedIds],
  )

  const beginnerPicks = useMemo(
    () =>
      filterAndSortBooks(books, copies, layout, {
        difficulty: 'Beginner',
        availability: 'available',
      }).slice(0, 4),
    [books, copies, layout],
  )

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="teal">Rule-Based Content Matching (Demo)</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            Personalized Recommendations
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Scored locally using your interests (
            {(activeStudent?.interests ?? ['Programming', 'Algorithms']).join(', ')}),{' '}
            {activeStudent?.preferredDifficulty ?? 'Intermediate'} reading level, saved favorites,
            and live copy availability.
          </p>
        </div>
        <Link to="/student/settings">
          <Button variant="outline" size="sm">
            Tune Subject Interests
          </Button>
        </Link>
      </div>

      {/* Recommended For You */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-blue dark:text-brand-cyan" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[var(--is-text)]">
            Recommended For You
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {topRecommended.map((item) => (
            <Card key={item.book.id} className="flex gap-4 p-4">
              <Link to={`/books/${item.book.id}`} className="shrink-0">
                <BookCover
                  title={item.book.title}
                  author={item.book.author}
                  subject={item.book.subject}
                  coverUrl={item.book.coverUrl}
                  motif={item.book.coverMotif}
                  accent={item.book.coverAccent}
                  secondary={item.book.coverSecondary}
                  size="sm"
                />
              </Link>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="blue">{item.book.subject}</Badge>
                  <Badge variant={item.availability.availableCopies > 0 ? 'success' : 'warning'}>
                    {item.availability.availableCopies} available
                  </Badge>
                </div>
                <Link to={`/books/${item.book.id}`}>
                  <h3 className="line-clamp-1 font-display text-base font-bold text-[var(--is-text)] hover:text-brand-blue">
                    {item.book.title}
                  </h3>
                </Link>
                <p className="text-xs text-[var(--is-text-muted)]">{item.book.author}</p>

                <ul className="space-y-0.5 text-xs text-brand-teal">
                  {item.reasons.slice(0, 2).map((reason) => (
                    <li key={reason}>• {reason}</li>
                  ))}
                </ul>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Link to={`/books/${item.book.id}`}>
                    <Button size="sm" variant="outline">
                      View Details
                    </Button>
                  </Link>
                  {item.availability.primaryRack ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setNavigationTarget(item.book.id, item.availability.primaryCopy?.id ?? null)
                        navigate(`/navigate?bookId=${item.book.id}`)
                      }}
                    >
                      <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Rack {item.availability.primaryRack.code}</span>
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Beginner-Friendly Available Collection */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[var(--is-text)]">
          Beginner-Friendly & Ready on Shelf
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {beginnerPicks.map((book) => (
            <Card key={book.id} interactive className="flex flex-col justify-between gap-3 p-4">
              <div className="flex gap-3">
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
                  <Link to={`/books/${book.id}`}>
                    <h3 className="line-clamp-2 font-display text-xs font-bold text-[var(--is-text)]">
                      {book.title}
                    </h3>
                  </Link>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--is-text-muted)]">
                    {book.subject}
                  </p>
                </div>
              </div>
              <Link to={`/books/${book.id}`}>
                <Button size="sm" variant="outline" className="w-full">
                  Inspect Copy
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}
