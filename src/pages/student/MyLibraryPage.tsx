import { useState, type FormEvent } from 'react'
import { BookMarked, Compass, Edit3, Plus, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, BookCover, Button, Card, EmptyState, Input } from '@/components/ui'
import { getBookAvailability } from '@/features/books/catalogUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'

/**
 * Page 14 — Student My Library managing active loans, reading progress, saved books, and custom reading lists.
 */
export function MyLibraryPage() {
  const navigate = useNavigate()
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const transactions = useLibraryStore((state) => state.transactions)
  const favorites = useLibraryStore((state) => state.favorites)
  const recentlyViewedIds = useLibraryStore((state) => state.recentlyViewedIds)
  const readingLists = useLibraryStore((state) => state.readingLists)
  const readingProgressByBookId = useLibraryStore((state) => state.readingProgressByBookId)
  const updateReadingProgress = useLibraryStore((state) => state.updateReadingProgress)
  const createReadingList = useLibraryStore((state) => state.createReadingList)
  const renameReadingList = useLibraryStore((state) => state.renameReadingList)
  const removeBookFromReadingList = useLibraryStore((state) => state.removeBookFromReadingList)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const pushToast = useToastStore((state) => state.push)

  const [newListName, setNewListName] = useState('')
  const [newListDesc, setNewListDesc] = useState('')
  const [editingListId, setEditingListId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  const activeLoans = transactions.filter(
    (t) => t.studentId === activeStudentId && t.status !== 'returned',
  )
  const completedLoans = transactions.filter(
    (t) => t.studentId === activeStudentId && t.status === 'returned',
  )
  const myLists = readingLists.filter((l) => l.studentId === activeStudentId)
  const savedBooks = books.filter((b) => favorites.includes(b.id))
  const recentBooks = recentlyViewedIds
    .map((id) => books.find((b) => b.id === id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b))

  const handleCreateList = (event: FormEvent) => {
    event.preventDefault()
    if (!newListName.trim()) return
    createReadingList(newListName, newListDesc || 'Custom study collection')
    pushToast({ title: 'Reading list created', description: newListName, tone: 'success' })
    setNewListName('')
    setNewListDesc('')
  }

  return (
    <div className="space-y-8">
      <div>
        <Badge variant="blue">Personal Shelf (Demo)</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          My Library
        </h1>
        <p className="text-sm text-[var(--is-text-muted)]">
          Manage borrowed books, due dates, reading progress, saved titles, and custom study lists.
        </p>
      </div>

      {/* Currently Borrowed */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[var(--is-text)]">
          Currently Borrowed ({activeLoans.length})
        </h2>
        {activeLoans.length === 0 ? (
          <EmptyState
            title="No active borrowed books"
            description="Visit Explore Books or ask a librarian to issue a demonstration copy."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {activeLoans.map((txn) => {
              const book = books.find((b) => b.id === txn.bookId)
              if (!book) return null
              const progress = readingProgressByBookId[book.id] ?? txn.readingProgress
              const avail = getBookAvailability(book.id, copies, layout)
              return (
                <Card key={txn.id} className="flex gap-4 p-4">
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

                    <div className="space-y-1">
                      <label className="flex justify-between text-xs text-[var(--is-text-muted)]">
                        <span>Reading Progress</span>
                        <span className="font-semibold text-[var(--is-text)]">{progress}%</span>
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={progress}
                        aria-label={`Reading progress for ${book.title}`}
                        onChange={(e) => updateReadingProgress(book.id, Number(e.target.value))}
                        className="w-full accent-brand-teal"
                      />
                    </div>

                    {avail.primaryRack ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setNavigationTarget(book.id, avail.primaryCopy?.id ?? null)
                          navigate(`/navigate?bookId=${book.id}`)
                        }}
                      >
                        <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Rack {avail.primaryRack.code}</span>
                      </Button>
                    ) : null}
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      {/* Reading Lists */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[var(--is-text)]">
            Reading Lists ({myLists.length})
          </h2>
        </div>

        <Card>
          <form onSubmit={handleCreateList} className="grid gap-3 sm:grid-cols-3">
            <Input
              placeholder="New reading list name..."
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              aria-label="New reading list name"
            />
            <Input
              placeholder="Short description..."
              value={newListDesc}
              onChange={(e) => setNewListDesc(e.target.value)}
              aria-label="Reading list description"
            />
            <Button type="submit" variant="primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Reading List</span>
            </Button>
          </form>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          {myLists.map((list) => (
            <Card key={list.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                {editingListId === list.id ? (
                  <div className="flex flex-1 gap-2">
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      aria-label="Edit list name"
                    />
                    <Button
                      size="sm"
                      onClick={() => {
                        if (editName.trim()) {
                          renameReadingList(list.id, editName, list.description)
                        }
                        setEditingListId(null)
                      }}
                    >
                      Save
                    </Button>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center gap-2">
                      <BookMarked className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                      <h3 className="font-display text-base font-bold text-[var(--is-text)]">
                        {list.name}
                      </h3>
                    </div>
                    <p className="text-xs text-[var(--is-text-muted)]">{list.description}</p>
                  </div>
                )}
                <button
                  type="button"
                  aria-label={`Rename ${list.name}`}
                  onClick={() => {
                    setEditingListId(list.id)
                    setEditName(list.name)
                  }}
                  className="cursor-pointer rounded-lg p-1.5 text-[var(--is-text-muted)] hover:bg-[var(--is-surface-muted)]"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {list.bookIds.length === 0 ? (
                <p className="text-xs text-[var(--is-text-muted)]">
                  No books added yet. Add titles from any Book Details page.
                </p>
              ) : (
                <ul className="space-y-2">
                  {list.bookIds.map((id) => {
                    const bk = books.find((b) => b.id === id)
                    if (!bk) return null
                    return (
                      <li
                        key={id}
                        className="flex items-center justify-between rounded-xl border border-[var(--is-border)] px-3 py-2 text-xs"
                      >
                        <Link
                          to={`/books/${bk.id}`}
                          className="truncate font-medium text-[var(--is-text)] hover:text-brand-blue"
                        >
                          {bk.title}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeBookFromReadingList(list.id, bk.id)}
                          aria-label={`Remove ${bk.title} from ${list.name}`}
                          className="cursor-pointer text-[var(--is-text-muted)] hover:text-brand-error"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>
          ))}
        </div>
      </section>

      {/* Completed & Recently Viewed */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-display text-base font-bold text-[var(--is-text)]">
            Completed Reading ({completedLoans.length})
          </h2>
          {completedLoans.map((txn) => {
            const bk = books.find((b) => b.id === txn.bookId)
            if (!bk) return null
            return (
              <div
                key={txn.id}
                className="flex items-center justify-between rounded-xl border border-[var(--is-border)] px-3 py-2 text-xs"
              >
                <span className="font-medium text-[var(--is-text)]">{bk.title}</span>
                <Badge variant="success">Returned {txn.returnedAt}</Badge>
              </div>
            )
          })}
        </Card>

        <Card className="space-y-3">
          <h2 className="font-display text-base font-bold text-[var(--is-text)]">
            Saved & Recently Viewed ({savedBooks.length} saved · {recentBooks.length} recent)
          </h2>
          <div className="space-y-2">
            {recentBooks.slice(0, 4).map((bk) => (
              <Link
                key={bk.id}
                to={`/books/${bk.id}`}
                className="flex items-center justify-between rounded-xl border border-[var(--is-border)] px-3 py-2 text-xs hover:bg-[var(--is-surface-muted)]"
              >
                <span className="truncate font-medium text-[var(--is-text)]">{bk.title}</span>
                <span className="text-[var(--is-text-muted)]">{bk.subject}</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
