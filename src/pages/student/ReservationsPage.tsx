import { useState } from 'react'
import { CalendarClock, MapPin, XCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, ConfirmDialog, EmptyState } from '@/components/ui'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'

/**
 * Page 18 — Student book reservations with pickup location details and cancellation workflow.
 */
export function ReservationsPage() {
  const books = useLibraryStore((state) => state.books)
  const reservations = useLibraryStore((state) => state.reservations)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const cancelReservation = useLibraryStore((state) => state.cancelReservation)
  const pushToast = useToastStore((state) => state.push)

  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null)

  const myReservations = reservations.filter((r) => r.studentId === activeStudentId)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="teal">Demonstration Reservations</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            Reservations
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Track pending, approved, ready-for-collection, and cancelled book holds.
          </p>
        </div>
        <Link to="/explore">
          <Button variant="primary" size="sm">
            Reserve Another Book
          </Button>
        </Link>
      </div>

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
                      Shelf: Rack {res.rackCode} · Shelf {res.shelfNumber} · Pickup:{' '}
                      {res.pickupDesk}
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
