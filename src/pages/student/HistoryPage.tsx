import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Card, EmptyState, Input, Select } from '@/components/ui'
import { useLibraryStore } from '@/stores/useLibraryStore'

/**
 * Page 19 — Demonstration borrowing history and active loan ledger for the student.
 */
export function HistoryPage() {
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const transactions = useLibraryStore((state) => state.transactions)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'borrowed' | 'returned' | 'overdue'>(
    'all',
  )

  const records = useMemo(() => {
    return transactions
      .filter((t) => t.studentId === activeStudentId)
      .filter((t) => (statusFilter === 'all' ? true : t.status === statusFilter))
      .filter((t) => {
        const q = query.trim().toLowerCase()
        if (!q) return true
        const bk = books.find((b) => b.id === t.bookId)
        return (
          (bk?.title.toLowerCase().includes(q) ?? false) ||
          (bk?.author.toLowerCase().includes(q) ?? false)
        )
      })
  }, [transactions, activeStudentId, statusFilter, query, books])

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">Demonstration Records</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          Borrowing History
        </h1>
        <p className="text-sm text-[var(--is-text-muted)]">
          Review active loans, due dates, returned items, and reading completion progress.
        </p>
      </div>

      <Card className="grid gap-3 p-4 sm:grid-cols-2">
        <Input
          placeholder="Search borrowing records..."
          icon={<Search className="h-4 w-4" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search borrowing history"
        />
        <Select
          aria-label="Filter by loan status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | 'borrowed' | 'returned' | 'overdue')
          }
        >
          <option value="all">All Statuses</option>
          <option value="borrowed">Currently Borrowed</option>
          <option value="returned">Returned</option>
          <option value="overdue">Overdue</option>
        </Select>
      </Card>

      {records.length === 0 ? (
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
              {records.map((txn) => {
                const bk = books.find((b) => b.id === txn.bookId)
                const copy = copies.find((c) => c.id === txn.copyId)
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
                          txn.status === 'returned'
                            ? 'success'
                            : txn.status === 'overdue'
                              ? 'error'
                              : 'blue'
                        }
                      >
                        {txn.status}
                      </Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
