import { useMemo, useState, type FormEvent } from 'react'
import {
  BookMarked,
  BookOpen,
  BookmarkPlus,
  CalendarClock,
  Compass,
  Edit3,
  Heart,
  History,
  MapPin,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Badge,
  BookCover,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Select,
} from '@/components/ui'
import { getBookAvailability } from '@/features/books/catalogUtils'
import { computeLoanMetrics } from '@/features/books/circulationUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import { cn } from '@/utils/cn'

export type MyLibraryTab = 'borrowed' | 'reservations' | 'favorites' | 'lists' | 'history'

const VALID_TABS: MyLibraryTab[] = ['borrowed', 'reservations', 'favorites', 'lists', 'history']

/**
 * Page 14 — Consolidated My Library workspace uniting Borrowed Books, Reservations, Favorites,
 * Reading Lists, and Borrowing History behind an accessible tab bar.
 */
export function MyLibraryPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawTab = searchParams.get('tab') as MyLibraryTab | null
  const activeTab: MyLibraryTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'borrowed'

  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const transactions = useLibraryStore((state) => state.transactions)
  const reservations = useLibraryStore((state) => state.reservations)
  const renewalRequests = useLibraryStore((state) => state.renewalRequests)
  const settings = useLibraryStore((state) => state.settings)
  const favorites = useLibraryStore((state) => state.favorites)
  const readingLists = useLibraryStore((state) => state.readingLists)
  const readingProgressByBookId = useLibraryStore((state) => state.readingProgressByBookId)
  const updateReadingProgress = useLibraryStore((state) => state.updateReadingProgress)
  const requestLoanRenewal = useLibraryStore((state) => state.requestLoanRenewal)
  const cancelReservation = useLibraryStore((state) => state.cancelReservation)
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite)
  const createReadingList = useLibraryStore((state) => state.createReadingList)
  const renameReadingList = useLibraryStore((state) => state.renameReadingList)
  const addBookToReadingList = useLibraryStore((state) => state.addBookToReadingList)
  const removeBookFromReadingList = useLibraryStore((state) => state.removeBookFromReadingList)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const pushToast = useToastStore((state) => state.push)

  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null)
  const [renewLoanId, setRenewLoanId] = useState<string | null>(null)
  const [renewReason, setRenewReason] = useState('')
  const [favQuery, setFavQuery] = useState('')
  const [favSubject, setFavSubject] = useState('All')
  const [favSort, setFavSort] = useState<'title' | 'subject'>('title')
  const [newListName, setNewListName] = useState('')
  const [newListDesc, setNewListDesc] = useState('')
  const [editingListId, setEditingListId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [histQuery, setHistQuery] = useState('')
  const [histStatus, setHistStatus] = useState<'all' | 'borrowed' | 'returned' | 'overdue'>('all')

  const dailyFine = settings.dailyOverdueFineInr ?? 0
  const borrowCap = Math.min(settings.maxBorrowLimit || 3, 3)

  const activeLoans = transactions.filter(
    (t) => t.studentId === activeStudentId && t.status !== 'returned',
  )
  const myReservations = reservations.filter((r) => r.studentId === activeStudentId)
  const myLists = readingLists.filter((l) => l.studentId === activeStudentId)
  const defaultList = myLists[0]

  const favoriteBooks = useMemo(() => {
    const list = books.filter((b) => favorites.includes(b.id))
    const filtered = list.filter((b) => {
      const q = favQuery.trim().toLowerCase()
      const matchesQ = !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
      const matchesSub = favSubject === 'All' || b.subject === favSubject
      return matchesQ && matchesSub
    })
    return [...filtered].sort((a, b) =>
      favSort === 'subject' ? a.subject.localeCompare(b.subject) : a.title.localeCompare(b.title),
    )
  }, [books, favorites, favQuery, favSubject, favSort])

  const favoriteSubjects = Array.from(
    new Set(books.filter((b) => favorites.includes(b.id)).map((b) => b.subject)),
  )

  const historyRecords = useMemo(() => {
    return transactions
      .filter((t) => t.studentId === activeStudentId)
      .filter((t) => (histStatus === 'all' ? true : t.status === histStatus))
      .filter((t) => {
        const q = histQuery.trim().toLowerCase()
        if (!q) return true
        const bk = books.find((b) => b.id === t.bookId)
        return (
          (bk?.title.toLowerCase().includes(q) ?? false) ||
          (bk?.author.toLowerCase().includes(q) ?? false)
        )
      })
  }, [transactions, activeStudentId, histStatus, histQuery, books])

  const switchTab = (tab: MyLibraryTab) => {
    setSearchParams(tab === 'borrowed' ? {} : { tab })
  }

  const handleCreateList = (event: FormEvent) => {
    event.preventDefault()
    if (!newListName.trim()) return
    createReadingList(newListName, newListDesc || 'Custom study collection')
    pushToast({ title: 'Reading list created', description: newListName, tone: 'success' })
    setNewListName('')
    setNewListDesc('')
  }

  const tabs: Array<{
    id: MyLibraryTab
    label: string
    icon: typeof BookOpen
    count: number
  }> = [
    { id: 'borrowed', label: 'Currently Borrowed', icon: BookOpen, count: activeLoans.length },
    {
      id: 'reservations',
      label: 'Reservations',
      icon: CalendarClock,
      count: myReservations.length,
    },
    { id: 'favorites', label: 'Favorites', icon: Heart, count: favorites.length },
    { id: 'lists', label: 'Reading Lists', icon: BookMarked, count: myLists.length },
    { id: 'history', label: 'Borrowing History', icon: History, count: historyRecords.length },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="blue">Personal Reading Workspace</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            My Library
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Manage borrowed books, reservations, favorites, reading lists, and borrowing history in
            one unified workspace.
          </p>
        </div>
        <Link to="/explore">
          <Button variant="primary" size="sm">
            Explore Catalog
          </Button>
        </Link>
      </div>

      {/* Unified Tab Bar */}
      <div
        role="tablist"
        aria-label="My Library sections"
        className="scrollbar-none flex gap-2 overflow-x-auto border-b border-[var(--is-border)] pb-3"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon
          const selected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => switchTab(tab.id)}
              className={cn(
                'inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold',
                selected
                  ? 'border-brand-blue bg-brand-blue text-white'
                  : 'border-[var(--is-border)] bg-[var(--is-surface)] text-[var(--is-text-secondary)] hover:bg-[var(--is-surface-muted)]',
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px]',
                  selected
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--is-surface-muted)] text-[var(--is-text-muted)]',
                )}
              >
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Tab 1: Currently Borrowed */}
      {activeTab === 'borrowed' ? (
        <section aria-label="Currently Borrowed" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface-muted)]/60 px-4 py-2.5 text-xs">
            <span className="font-medium text-[var(--is-text)]">
              Active Borrowed Books:{' '}
              <strong>
                {activeLoans.length} / {borrowCap}
              </strong>{' '}
              · {settings.defaultLoanDays || 14}-Day Loan Period
            </span>
            <span className="text-[var(--is-text-muted)]">
              Overdue Fine Policy: <strong>₹{dailyFine}/day</strong> · Reminders at 5d, 1d &amp; due
              date
            </span>
          </div>

          {activeLoans.length === 0 ? (
            <EmptyState
              title="No active borrowed books"
              description="Visit Explore Books or ask a librarian to issue a physical copy at the desk."
              action={
                <Link to="/explore">
                  <Button variant="primary" size="sm">
                    Browse Books
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {activeLoans.map((txn) => {
                const book = books.find((b) => b.id === txn.bookId)
                if (!book) return null
                const progress = readingProgressByBookId[book.id] ?? txn.readingProgress
                const avail = getBookAvailability(book.id, copies, layout)
                const computed = computeLoanMetrics(txn, dailyFine)
                const pendingRenewal = renewalRequests.find(
                  (rr) => rr.loanId === txn.id && rr.status === 'pending',
                )
                const canRequestRenewal = (txn.renewalCount ?? 0) < 2 && !pendingRenewal

                return (
                  <Card key={txn.id} className="flex gap-4 p-4">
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
                          <h2 className="truncate font-display text-sm font-bold text-[var(--is-text)]">
                            {book.title}
                          </h2>
                        </Link>
                        <Badge variant={computed.effectiveStatus === 'overdue' ? 'error' : 'teal'}>
                          {computed.effectiveStatus === 'overdue'
                            ? `Overdue (${computed.overdueDays}d · ₹${computed.fineInr})`
                            : `Due ${txn.dueAt}`}
                        </Badge>
                      </div>

                      <p className="text-[11px] text-[var(--is-text-muted)]">
                        Borrowed {txn.borrowedAt} · Renewals used: {txn.renewalCount ?? 0} / 2
                      </p>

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

                      <div className="flex flex-wrap items-center gap-2 pt-1">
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

                        {pendingRenewal ? (
                          <Badge variant="warning">Renewal Pending Approval</Badge>
                        ) : canRequestRenewal ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setRenewLoanId(renewLoanId === txn.id ? null : txn.id)
                              setRenewReason('')
                            }}
                          >
                            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Request Renewal</span>
                          </Button>
                        ) : (
                          <Badge variant="neutral">Max Renewals Reached</Badge>
                        )}
                      </div>

                      {renewLoanId === txn.id ? (
                        <div className="space-y-2 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-2.5">
                          <Input
                            placeholder="Optional reason for +7 day extension..."
                            value={renewReason}
                            onChange={(e) => setRenewReason(e.target.value)}
                            aria-label="Renewal request reason"
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => {
                                const res = requestLoanRenewal(txn.id, renewReason, 7)
                                pushToast({
                                  title: res.ok
                                    ? 'Renewal request sent'
                                    : 'Renewal request blocked',
                                  description: res.message,
                                  tone: res.ok ? 'success' : 'error',
                                })
                                if (res.ok) {
                                  setRenewLoanId(null)
                                  setRenewReason('')
                                }
                              }}
                            >
                              Submit (+7 Days)
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setRenewLoanId(null)}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* Tab 2: Reservations */}
      {activeTab === 'reservations' ? (
        <section aria-label="Reservations" className="space-y-4">
          {myReservations.length === 0 ? (
            <EmptyState
              title="No reservations yet"
              description="Reserve any available title from its Book Details page."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {myReservations.map((res) => {
                const book = books.find((b) => b.id === res.bookId)
                const canCancel =
                  res.status === 'pending' || res.status === 'approved' || res.status === 'ready'
                return (
                  <Card key={res.id} className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link to={`/books/${res.bookId}`}>
                          <h2 className="font-display text-base font-bold text-[var(--is-text)] hover:text-brand-blue">
                            {book?.title ?? res.bookId}
                          </h2>
                        </Link>
                        <p className="text-xs text-[var(--is-text-muted)]">
                          Reservation ID: {res.id} · Created {res.createdAt}
                        </p>
                      </div>
                      <Badge
                        variant={
                          res.status === 'ready' || res.status === 'completed'
                            ? 'success'
                            : res.status === 'pending' || res.status === 'approved'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {res.status}
                      </Badge>
                    </div>

                    <div className="space-y-1 rounded-xl bg-[var(--is-surface-muted)] p-3 text-xs text-[var(--is-text-secondary)]">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                        <span>
                          Rack {res.rackCode} · Shelf {res.shelfNumber} · Pickup: {res.pickupDesk}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <CalendarClock className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
                        <span>Hold expires: {res.expiresAt}</span>
                      </p>
                    </div>

                    {canCancel ? (
                      <Button variant="outline" size="sm" onClick={() => setCancelTargetId(res.id)}>
                        <XCircle className="h-3.5 w-3.5 text-brand-error" aria-hidden="true" />
                        <span>Cancel Reservation</span>
                      </Button>
                    ) : null}
                  </Card>
                )
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* Tab 3: Favorites */}
      {activeTab === 'favorites' ? (
        <section aria-label="Favorites" className="space-y-4">
          <Card className="grid gap-3 p-4 sm:grid-cols-3">
            <Input
              placeholder="Search saved books..."
              icon={<Search className="h-4 w-4" />}
              value={favQuery}
              onChange={(e) => setFavQuery(e.target.value)}
              aria-label="Search favorites"
            />
            <Select
              aria-label="Filter by subject"
              value={favSubject}
              onChange={(e) => setFavSubject(e.target.value)}
            >
              <option value="All">All Saved Subjects</option>
              {favoriteSubjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Sort favorites"
              value={favSort}
              onChange={(e) => setFavSort(e.target.value as 'title' | 'subject')}
            >
              <option value="title">Sort by Title</option>
              <option value="subject">Sort by Subject</option>
            </Select>
          </Card>

          {favoriteBooks.length === 0 ? (
            <EmptyState
              title="No favorite books match"
              description="Bookmark titles from Explore Books or your Student Dashboard."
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
        </section>
      ) : null}

      {/* Tab 4: Reading Lists */}
      {activeTab === 'lists' ? (
        <section aria-label="Reading Lists" className="space-y-4">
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
                        <h2 className="font-display text-base font-bold text-[var(--is-text)]">
                          {list.name}
                        </h2>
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
      ) : null}

      {/* Tab 5: Borrowing History */}
      {activeTab === 'history' ? (
        <section aria-label="Borrowing History" className="space-y-4">
          <Card className="grid gap-3 p-4 sm:grid-cols-2">
            <Input
              placeholder="Search borrowing records..."
              icon={<Search className="h-4 w-4" />}
              value={histQuery}
              onChange={(e) => setHistQuery(e.target.value)}
              aria-label="Search borrowing history"
            />
            <Select
              aria-label="Filter by loan status"
              value={histStatus}
              onChange={(e) =>
                setHistStatus(e.target.value as 'all' | 'borrowed' | 'returned' | 'overdue')
              }
            >
              <option value="all">All Statuses</option>
              <option value="borrowed">Currently Borrowed</option>
              <option value="returned">Returned</option>
              <option value="overdue">Overdue</option>
            </Select>
          </Card>

          {historyRecords.length === 0 ? (
            <EmptyState
              title="No matching borrowing records"
              description="Try clearing the search query or status filter."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)]">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-[var(--is-border)] bg-[var(--is-surface-muted)] text-xs text-[var(--is-text-muted)] uppercase">
                  <tr>
                    <th className="px-4 py-3">Book</th>
                    <th className="px-4 py-3">Copy ID</th>
                    <th className="px-4 py-3">Borrowed</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Returned</th>
                    <th className="px-4 py-3">Progress</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--is-border)]">
                  {historyRecords.map((txn) => {
                    const bk = books.find((b) => b.id === txn.bookId)
                    const copy = copies.find((c) => c.id === txn.copyId)
                    const computed = computeLoanMetrics(txn, dailyFine)
                    return (
                      <tr key={txn.id} className="hover:bg-[var(--is-surface-muted)]/40">
                        <td className="px-4 py-3 font-medium text-[var(--is-text)]">
                          <Link to={`/books/${txn.bookId}`} className="hover:text-brand-blue">
                            {bk?.title ?? txn.bookId}
                          </Link>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[var(--is-text-muted)]">
                          {copy?.accessionNumber ?? txn.copyId}
                        </td>
                        <td className="px-4 py-3 text-xs">{txn.borrowedAt}</td>
                        <td className="px-4 py-3 text-xs">{txn.dueAt}</td>
                        <td className="px-4 py-3 text-xs">{txn.returnedAt ?? '—'}</td>
                        <td className="px-4 py-3 text-xs font-semibold">{txn.readingProgress}%</td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              computed.effectiveStatus === 'returned'
                                ? 'success'
                                : computed.effectiveStatus === 'overdue'
                                  ? 'error'
                                  : 'blue'
                            }
                          >
                            {computed.effectiveStatus}
                            {computed.effectiveStatus === 'overdue'
                              ? ` · ₹${computed.fineInr}`
                              : ''}
                          </Badge>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      <ConfirmDialog
        open={Boolean(cancelTargetId)}
        title="Cancel reservation?"
        description="Cancelling releases this physical copy back to available status in the demonstration inventory."
        confirmLabel="Cancel Hold"
        destructive
        onCancel={() => setCancelTargetId(null)}
        onConfirm={() => {
          if (cancelTargetId) {
            cancelReservation(cancelTargetId)
            pushToast({
              title: 'Reservation cancelled',
              description: 'Copy returned to available inventory.',
              tone: 'info',
            })
          }
          setCancelTargetId(null)
        }}
      />
    </div>
  )
}
