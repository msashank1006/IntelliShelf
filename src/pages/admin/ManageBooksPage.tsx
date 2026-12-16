import { useMemo, useState, type FormEvent } from 'react'
import { Edit3, Eye, Plus, Search, Trash2 } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { AdminSubNav } from '@/components/layout/AdminSubNav'
import {
  Badge,
  BookCover,
  Button,
  Card,
  ConfirmDialog,
  Input,
  Select,
  Textarea,
} from '@/components/ui'
import { ALL_SUBJECTS } from '@/data/books'
import { getBookAvailability } from '@/features/books/catalogUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { Book, BookDifficulty, SubjectCategory } from '@/types/library'

const PAGE_SIZE = 10

/**
 * Page 23 — Librarian CRUD catalog management for book titles.
 */
export function ManageBooksPage() {
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const upsertBook = useLibraryStore((state) => state.upsertBook)
  const deleteBook = useLibraryStore((state) => state.deleteBook)
  const pushToast = useToastStore((state) => state.push)

  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [subjectFilter, setSubjectFilter] = useState<'All' | SubjectCategory>('All')
  const [page, setPage] = useState(1)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [formOpen, setFormOpen] = useState(() => searchParams.get('action') === 'add')
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [subject, setSubject] = useState<SubjectCategory>('Programming')
  const [difficulty, setDifficulty] = useState<BookDifficulty>('Intermediate')
  const [isbn, setIsbn] = useState('')
  const [description, setDescription] = useState('')
  const [topicsText, setTopicsText] = useState('Algorithms, Fundamentals')

  const openNewForm = () => {
    setEditingBook(null)
    setTitle('')
    setAuthor('')
    setSubject('Programming')
    setDifficulty('Intermediate')
    setIsbn('')
    setDescription('')
    setTopicsText('Programming, Study')
    setFormOpen(true)
  }

  const openEditForm = (book: Book) => {
    setEditingBook(book)
    setTitle(book.title)
    setAuthor(book.author)
    setSubject(book.subject)
    setDifficulty(book.difficulty)
    setIsbn(book.isbn ?? '')
    setDescription(book.description)
    setTopicsText(book.topics.join(', '))
    setFormOpen(true)
  }

  const handleSave = (event: FormEvent) => {
    event.preventDefault()
    if (title.trim().length < 2 || author.trim().length < 2) {
      pushToast({
        title: 'Validation error',
        description: 'Title and author are required.',
        tone: 'error',
      })
      return
    }
    if (isbn.trim() && !/^[0-9-]{10,17}$/.test(isbn.trim())) {
      pushToast({
        title: 'Invalid ISBN format',
        description: 'Enter a valid 10- or 13-digit ISBN or leave blank.',
        tone: 'error',
      })
      return
    }

    const nextBook: Book = {
      id: editingBook?.id ?? `book-${Date.now().toString().slice(-4)}`,
      title: title.trim(),
      author: author.trim(),
      subject,
      category: 'Computer Science',
      difficulty,
      isbn: isbn.trim() || undefined,
      description: description.trim() || 'Catalog entry added in librarian demonstration portal.',
      topics: topicsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      coverAccent: editingBook?.coverAccent ?? '#1E3A8A',
      coverSecondary: editingBook?.coverSecondary ?? '#0D9488',
      callNumber: editingBook?.callNumber ?? `QA76.${Date.now().toString().slice(-3)}`,
    }

    upsertBook(nextBook)
    setFormOpen(false)
    pushToast({
      title: editingBook ? 'Book updated' : 'Book added to catalog',
      description: nextBook.title,
      tone: 'success',
    })
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return books.filter((b) => {
      const matchesSub = subjectFilter === 'All' || b.subject === subjectFilter
      const matchesQ =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.callNumber.toLowerCase().includes(q)
      return matchesSub && matchesQ
    })
  }, [books, query, subjectFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div className="space-y-6">
      <AdminSubNav
        tabs={[
          { label: 'Book Titles', to: '/admin/books' },
          { label: 'Physical Copies', to: '/admin/copies' },
        ]}
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="blue">Catalog Administration</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            Manage Books ({books.length})
          </h1>
        </div>
        <Button variant="primary" size="sm" onClick={openNewForm}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Book Title</span>
        </Button>
      </div>

      {formOpen ? (
        <Card className="grid gap-6 md:grid-cols-12">
          <form onSubmit={handleSave} className="space-y-4 md:col-span-9">
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              {editingBook ? `Edit: ${editingBook.title}` : 'Create New Book Title'}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Book Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <Input
                label="Author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                required
              />
              <Select
                label="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectCategory)}
              >
                {ALL_SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </Select>
              <Select
                label="Difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as BookDifficulty)}
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </Select>
              <Input
                label="ISBN (optional)"
                placeholder="978-..."
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
              />
              <Input
                label="Topics (comma separated)"
                value={topicsText}
                onChange={(e) => setTopicsText(e.target.value)}
              />
            </div>
            <Textarea
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="flex gap-2">
              <Button type="submit" variant="primary">
                Save Book
              </Button>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>

          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-4 md:col-span-3">
            <span className="text-xs font-medium text-[var(--is-text-muted)]">Cover Preview</span>
            <BookCover
              title={title || 'Untitled Book'}
              author={author || 'Author'}
              subject={subject}
              motif={editingBook?.coverMotif}
              accent={editingBook?.coverAccent ?? '#1E3A8A'}
              secondary={editingBook?.coverSecondary ?? '#0D9488'}
              size="md"
            />
          </div>
        </Card>
      ) : null}

      <Card className="grid gap-3 p-4 sm:grid-cols-2">
        <Input
          placeholder="Search title, author, or call number..."
          icon={<Search className="h-4 w-4" />}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(1)
          }}
        />
        <Select
          value={subjectFilter}
          onChange={(e) => {
            setSubjectFilter(e.target.value as 'All' | SubjectCategory)
            setPage(1)
          }}
        >
          <option value="All">All Subjects</option>
          {ALL_SUBJECTS.map((sub) => (
            <option key={sub} value={sub}>
              {sub}
            </option>
          ))}
        </Select>
      </Card>

      <div className="overflow-x-auto rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)]">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-[var(--is-border)] bg-[var(--is-surface-muted)] text-xs text-[var(--is-text-muted)] uppercase">
            <tr>
              <th className="px-4 py-3">Title & Author</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Call No.</th>
              <th className="px-4 py-3">Copies (Avail/Total)</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--is-border)]">
            {pageItems.map((book) => {
              const avail = getBookAvailability(book.id, copies, layout)
              return (
                <tr key={book.id} className="hover:bg-[var(--is-surface-muted)]/40">
                  <td className="px-4 py-3">
                    <p className="font-medium text-[var(--is-text)]">{book.title}</p>
                    <p className="text-xs text-[var(--is-text-muted)]">{book.author}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="neutral">{book.subject}</Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{book.callNumber}</td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-semibold text-brand-success">
                      {avail.availableCopies}
                    </span>{' '}
                    / {avail.totalCopies}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <Link to={`/books/${book.id}`}>
                        <Button size="sm" variant="ghost" aria-label={`View ${book.title}`}>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Edit ${book.title}`}
                        onClick={() => openEditForm(book)}
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${book.title}`}
                        onClick={() => setDeleteTargetId(book.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-brand-error" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-[var(--is-text-muted)]">
        <span>
          Page {safePage} of {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title="Delete book title?"
        description="Deleting removes this title and any unloaned copies. Titles with active borrowed copies cannot be deleted."
        confirmLabel="Delete Book"
        destructive
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) {
            const res = deleteBook(deleteTargetId)
            pushToast({
              title: res.ok ? 'Book deleted' : 'Deletion blocked',
              description: res.message,
              tone: res.ok ? 'info' : 'error',
            })
          }
          setDeleteTargetId(null)
        }}
      />
    </div>
  )
}
