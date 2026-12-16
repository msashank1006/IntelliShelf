import { useMemo, useState } from 'react'
import { CheckCircle2, Clock, RefreshCw, RotateCcw, TriangleAlert, XCircle } from 'lucide-react'
import { AdminSubNav } from '@/components/layout/AdminSubNav'
import { Badge, Button, Card, EmptyState } from '@/components/ui'
import { computeLoanMetrics } from '@/features/books/circulationUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'

/**
 * Dedicated Library Staff view for Overdue Loans, Books Due Within 5 Days,
 * Pending Student Renewal Requests, and Automated Reminder Sync.
 */
export function OverdueRenewalsPage() {
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const students = useLibraryStore((state) => state.students)
  const transactions = useLibraryStore((state) => state.transactions)
  const renewalRequests = useLibraryStore((state) => state.renewalRequests)
  const settings = useLibraryStore((state) => state.settings)
  const returnBookCopy = useLibraryStore((state) => state.returnBookCopy)
  const reviewRenewalRequest = useLibraryStore((state) => state.reviewRenewalRequest)
  const runReminderProcessor = useLibraryStore((state) => state.runReminderProcessor)
  const pushToast = useToastStore((state) => state.push)

  const [runningSync, setRunningSync] = useState(false)
  const dailyFine = settings.dailyOverdueFineInr ?? 0

  const { overdueLoans, dueSoonLoans } = useMemo(() => {
    const overdue: typeof transactions = []
    const dueSoon: typeof transactions = []
    for (const loan of transactions) {
      if (loan.status === 'returned' || loan.returnedAt) continue
      const metrics = computeLoanMetrics(loan, dailyFine)
      if (metrics.effectiveStatus === 'overdue') {
        overdue.push(loan)
      } else if (metrics.daysRemaining >= 0 && metrics.daysRemaining <= 5) {
        dueSoon.push(loan)
      }
    }
    return { overdueLoans: overdue, dueSoonLoans: dueSoon }
  }, [transactions, dailyFine])

  const pendingRenewals = useMemo(
    () => renewalRequests.filter((r) => r.status === 'pending'),
    [renewalRequests],
  )

  const handleRunReminders = async () => {
    setRunningSync(true)
    try {
      const summary = await runReminderProcessor()
      pushToast({
        title: 'Reminders & overdues synced',
        description: `${summary.remindersCreated} new alert(s), ${summary.overdueUpdated} loan(s) marked overdue.`,
        tone: 'success',
      })
    } catch (err) {
      pushToast({
        title: 'Reminder run failed',
        description: err instanceof Error ? err.message : 'Unable to sync reminders.',
        tone: 'error',
      })
    } finally {
      setRunningSync(false)
    }
  }

  return (
    <div className="space-y-6">
      <AdminSubNav
        tabs={[
          { label: 'Borrow & Return', to: '/admin/transactions' },
          { label: 'Overdue & Renewals', to: '/admin/renewals' },
          { label: 'Reservations', to: '/admin/reservations' },
        ]}
      />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="warning">Circulation Follow-Up · ₹{dailyFine}/day Overdue Fine</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            Overdue Loans &amp; Renewal Requests
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Review student renewal requests, track overdue copies, monitor 5-day due deadlines, and
            dispatch reminders.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={runningSync}
          onClick={() => void handleRunReminders()}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${runningSync ? 'animate-spin' : ''}`} />
          <span>{runningSync ? 'Syncing...' : 'Run 5d/1d/Due Reminder Sync'}</span>
        </Button>
      </div>

      {/* Pending Renewal Requests */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#D4A64F]" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              Pending Renewal Requests ({pendingRenewals.length})
            </h2>
          </div>
          <span className="text-xs text-[var(--is-text-muted)]">Max 2 renewals per loan</span>
        </div>

        {pendingRenewals.length === 0 ? (
          <p className="text-xs text-[var(--is-text-muted)]">
            No pending renewal requests right now.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {pendingRenewals.map((req) => {
              const stu = students.find((s) => s.id === req.studentId)
              const bk = books.find((b) => b.id === req.bookId)
              const loan = transactions.find((t) => t.id === req.loanId)
              return (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)]/60 p-3.5 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[var(--is-text)]">
                        {bk?.title ?? req.bookId}
                      </span>
                      <Badge variant="warning">+{req.requestedDays}d</Badge>
                    </div>
                    <p className="text-[var(--is-text-secondary)]">
                      {stu?.name ?? req.studentId} ({stu?.studentCode ?? 'Student'}) · Due:{' '}
                      {loan?.dueAt ?? '—'} · Used: {loan?.renewalCount ?? 0}/2
                    </p>
                    {req.reason ? (
                      <p className="text-[var(--is-text-muted)]">
                        Reason: &ldquo;{req.reason}&rdquo;
                      </p>
                    ) : null}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        const res = reviewRenewalRequest(req.id, 'approved')
                        pushToast({
                          title: res.ok ? 'Renewal approved' : 'Action failed',
                          description: res.message,
                          tone: res.ok ? 'success' : 'error',
                        })
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Approve</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const res = reviewRenewalRequest(
                          req.id,
                          'rejected',
                          'Declined by circulation desk',
                        )
                        pushToast({
                          title: res.ok ? 'Renewal declined' : 'Action failed',
                          description: res.message,
                          tone: res.ok ? 'info' : 'error',
                        })
                      }}
                    >
                      <XCircle className="h-3.5 w-3.5 text-brand-error" aria-hidden="true" />
                      <span>Decline</span>
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      {/* Overdue Loans & Due Within 5 Days */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <TriangleAlert className="h-4 w-4 text-brand-error" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              Overdue Books ({overdueLoans.length})
            </h2>
          </div>

          {overdueLoans.length === 0 ? (
            <EmptyState
              title="No overdue loans"
              description="All active student loans are currently within their 14-day return window."
            />
          ) : (
            <div className="space-y-2.5">
              {overdueLoans.map((loan) => {
                const stu = students.find((s) => s.id === loan.studentId)
                const bk = books.find((b) => b.id === loan.bookId)
                const copy = copies.find((c) => c.id === loan.copyId)
                const computed = computeLoanMetrics(loan, dailyFine)
                return (
                  <div
                    key={loan.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-error/30 bg-brand-error/5 p-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate font-semibold text-[var(--is-text)]">
                        {bk?.title ?? loan.bookId}
                      </p>
                      <p className="text-[var(--is-text-muted)]">
                        {stu?.name ?? loan.studentId} · {copy?.accessionNumber ?? loan.copyId} · Due{' '}
                        {loan.dueAt}
                      </p>
                      <p className="font-semibold text-brand-error">
                        {computed.overdueDays} day(s) overdue · Fine: ₹{computed.fineInr}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const res = returnBookCopy(loan.id)
                        pushToast({
                          title: res.ok ? 'Copy returned' : 'Return error',
                          description: res.message,
                          tone: res.ok ? 'success' : 'error',
                        })
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Return</span>
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-brand-teal" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              Due Within 5 Days ({dueSoonLoans.length})
            </h2>
          </div>

          {dueSoonLoans.length === 0 ? (
            <EmptyState
              title="No books due in the next 5 days"
              description="Upcoming 5-day, 1-day, and due-date returns will appear here automatically."
            />
          ) : (
            <div className="space-y-2.5">
              {dueSoonLoans.map((loan) => {
                const stu = students.find((s) => s.id === loan.studentId)
                const bk = books.find((b) => b.id === loan.bookId)
                const copy = copies.find((c) => c.id === loan.copyId)
                const computed = computeLoanMetrics(loan, dailyFine)
                return (
                  <div
                    key={loan.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)]/60 p-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate font-semibold text-[var(--is-text)]">
                        {bk?.title ?? loan.bookId}
                      </p>
                      <p className="text-[var(--is-text-muted)]">
                        {stu?.name ?? loan.studentId} · {copy?.accessionNumber ?? loan.copyId} · Due{' '}
                        {loan.dueAt}
                      </p>
                    </div>
                    <Badge variant={computed.daysRemaining === 0 ? 'warning' : 'teal'}>
                      {computed.daysRemaining === 0
                        ? 'Due today'
                        : `${computed.daysRemaining}d left`}
                    </Badge>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
