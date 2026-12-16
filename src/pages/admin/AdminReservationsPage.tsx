import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { AdminSubNav } from '@/components/layout/AdminSubNav'
import { Badge, Button, Card, Input, Select } from '@/components/ui'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { ReservationStatus } from '@/types/library'

/**
 * Page 30 — Librarian Reservation Queue Management.
 */
export function AdminReservationsPage() {
  const books = useLibraryStore((state) => state.books)
  const students = useLibraryStore((state) => state.students)
  const reservations = useLibraryStore((state) => state.reservations)
  const updateReservationStatus = useLibraryStore((state) => state.updateReservationStatus)
  const issueBookCopy = useLibraryStore((state) => state.issueBookCopy)
  const pushToast = useToastStore((state) => state.push)

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ReservationStatus>('all')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return reservations
      .filter((r) => (statusFilter === 'all' ? true : r.status === statusFilter))
      .filter((r) => {
        if (!q) return true
        const bk = books.find((b) => b.id === r.bookId)
        const stu = students.find((s) => s.id === r.studentId)
        return (
          (bk?.title.toLowerCase().includes(q) ?? false) ||
          (stu?.name.toLowerCase().includes(q) ?? false)
        )
      })
  }, [reservations, statusFilter, query, books, students])

  return (
    <div className="space-y-6">
      <AdminSubNav
        tabs={[
          { label: 'Borrow & Return', to: '/admin/transactions' },
          { label: 'Overdue & Renewals', to: '/admin/renewals' },
          { label: 'Reservations', to: '/admin/reservations' },
        ]}
      />
      <div>
        <Badge variant="warning">Reservation Queue</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          Reservation Management
        </h1>
      </div>

      <Card className="grid gap-3 p-4 sm:grid-cols-2">
        <Input
          placeholder="Search student or book title..."
          icon={<Search className="h-4 w-4" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ReservationStatus)}
        >
          <option value="all">All Reservation Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="ready">Ready for Collection</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="expired">Expired</option>
        </Select>
      </Card>

      <div className="space-y-3">
        {filtered.map((res) => {
          const bk = books.find((b) => b.id === res.bookId)
          const stu = students.find((s) => s.id === res.studentId)
          return (
            <Card key={res.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-sm font-bold text-[var(--is-text)]">
                    {bk?.title ?? res.bookId}
                  </h2>
                  <Badge variant={res.status === 'ready' ? 'success' : 'warning'}>
                    {res.status}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--is-text-muted)]">
                  Student: {stu?.name ?? res.studentId} · Rack {res.rackCode} Shelf{' '}
                  {res.shelfNumber} · Expires {res.expiresAt}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {res.status === 'pending' ? (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => updateReservationStatus(res.id, 'approved')}
                  >
                    Approve
                  </Button>
                ) : null}
                {res.status === 'approved' ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => updateReservationStatus(res.id, 'ready')}
                  >
                    Mark Ready
                  </Button>
                ) : null}
                {res.status === 'ready' || res.status === 'approved' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const issued = issueBookCopy(res.studentId, res.copyId)
                      if (issued.ok) {
                        updateReservationStatus(res.id, 'completed')
                      }
                      pushToast({
                        title: issued.ok ? 'Collected & issued' : 'Issue blocked',
                        description: issued.message,
                        tone: issued.ok ? 'success' : 'error',
                      })
                    }}
                  >
                    Mark Collected
                  </Button>
                ) : null}
                {res.status === 'pending' || res.status === 'approved' || res.status === 'ready' ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => updateReservationStatus(res.id, 'cancelled')}
                  >
                    Reject / Cancel
                  </Button>
                ) : null}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
