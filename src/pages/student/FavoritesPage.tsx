import { useMemo, useState } from 'react'
import { BookmarkPlus, Compass, Search, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, BookCover, Button, Card, EmptyState, Input, Select } from '@/components/ui'
import { getBookAvailability } from '@/features/books/catalogUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'

/**
 * Page 17 — Saved favorite books with search, subject filtering, sorting, reading-list addition, and navigation.
 */
export function FavoritesPage() {
  const navigate = useNavigate()
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const favorites = useLibraryStore((state) => state.favorites)
  const readingLists = useLibraryStore((state) => state.readingLists)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite)
  const addBookToReadingList = useLibraryStore((state) => state.addBookToReadingList)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const pushToast = useToastStore((state) => state.push)

  const [query, setQuery] = useState('')
  const [subject, setSubject] = useState('All')
  const [sortBy, setSortBy] = useState<'title' | 'subject'>('title')

  const favoriteBooks = useMemo(() => {
    const list = books.filter((b) => favorites.includes(b.id))
    const filtered = list.filter((b) => {
      const q = query.trim().toLowerCase()
      const matchesQ = !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
      const matchesSub = subject === 'All' || b.subject === subject
      return matchesQ && matchesSub
    })
    return [...filtered].sort((a, b) =>
      sortBy === 'subject' ? a.subject.localeCompare(b.subject) : a.title.localeCompare(b.title),
    )
  }, [books, favorites, query, subject, sortBy])

  const subjects = Array.from(
    new Set(books.filter((b) => favorites.includes(b.id)).map((b) => b.subject)),
  )
  const defaultList = readingLists.find((l) => l.studentId === activeStudentId)

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="blue">Saved Collection</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          Favorites ({favorites.length})
        </h1>
      </div>

      <Card className="grid gap-3 p-4 sm:grid-cols-3">
        <Input
          placeholder="Search saved books..."
          icon={<Search className="h-4 w-4" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search favorites"
        />
        <Select
          aria-label="Filter by subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        >
          <option value="All">All Saved Subjects</option>
          {subjects.map((sub) => (
            <option key={sub} value={sub}>
              {sub}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Sort favorites"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'title' | 'subject')}
        >
          <option value="title">Sort by Title</option>
          <option value="subject">Sort by Subject</option>
        </Select>
      </Card>

      {favoriteBooks.length === 0 ? (
        <EmptyState
          title="No favorite books match"
          description="Bookmark titles from Explore Books or your Student Dashboard to keep them handy."
          action={
            <Link to="/explore">
              <Button variant="primary" size="sm">
                Explore Books
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {favoriteBooks.map((book) => {
            const avail = getBookAvailability(book.id, copies, layout)
            return (
              <Card key={book.id} className="flex gap-4 p-4">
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
                      <h2 className="truncate font-display text-base font-bold text-[var(--is-text)]">
                        {book.title}
                      </h2>
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(book.id)}
                      aria-label={`Remove ${book.title} from favorites`}
                      className="cursor-pointer text-[var(--is-text-muted)] hover:text-brand-error"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--is-text-muted)]">
                    {book.author} · {book.subject}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/books/${book.id}`}>
                      <Button size="sm" variant="outline">
                        Details
                      </Button>
                    </Link>
                    {avail.primaryRack ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setNavigationTarget(book.id, avail.primaryCopy?.id ?? null)
                          navigate(`/navigate?bookId=${book.id}`)
                        }}
                      >
                        <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Rack {avail.primaryRack.code}</span>
                      </Button>
                    ) : null}
                    {defaultList ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          addBookToReadingList(defaultList.id, book.id)
                          pushToast({
                            title: 'Added to reading list',
                            description: `${book.title} → ${defaultList.name}`,
                            tone: 'success',
                          })
                        }}
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add to List</span>
                      </Button>
                    ) : null}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
