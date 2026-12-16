import { useMemo, useState } from 'react'
import { BookOpen, History, Search, UserCheck, UserX, X } from 'lucide-react'
import { Badge, Button, Card, EmptyState, Input, Select } from '@/components/ui'
import { computeLoanMetrics } from '@/features/books/circulationUtils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'

/**
 * Page 25 — Live student records directory with Supabase status management and complete
 * per-student borrowing history, overdue tracking, and reservation inspection.
 */
export function ManageStudentsPage() {
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const students = useLibraryStore((state) => state.students)
  const transactions = useLibraryStore((state) => state.transactions)
  const reservations = useLibraryStore((state) => state.reservations)
  const renewalRequests = useLibraryStore((state) => state.renewalRequests)
  const settings = useLibraryStore((state) => state.settings)
  const setStudentAccountStatus = useLibraryStore((state) => state.setStudentAccountStatus)
  const pushToast = useToastStore((state) => state.push)

  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('All')
  const [year, setYear] = useState('All')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all')
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)

  const departments = Array.from(new Set(students.map((s) => s.department)))
  const years = Array.from(new Set(students.map((s) => s.academicYear)))
  const dailyFine = settings.dailyOverdueFineInr ?? 0
  const borrowCap = Math.min(settings.maxBorrowLimit || 3, 3)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return students.filter((s) => {
      const matchDept = department === 'All' || s.department === department
      const matchYear = year === 'All' || s.academicYear === year
      const matchStatus = statusFilter === 'all' || s.status === statusFilter
      const matchQ =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      return matchDept && matchYear && matchStatus && matchQ
    })
  }, [students, department, year, statusFilter, query])

  const selectedStudent = students.find((s) => s.id === selectedStudentId) ?? null
  const selectedLoans = useMemo(
    () => (selectedStudent ? transactions.filter((t) => t.studentId === selectedStudent.id) : []),
    [selectedStudent, transactions],
  )
  const selectedReservations = useMemo(
    () => (selectedStudent ? reservations.filter((r) => r.studentId === selectedStudent.id) : []),
    [selectedStudent, reservations],
  )
  const selectedRenewals = useMemo(
    () =>
      selectedStudent ? renewalRequests.filter((rr) => rr.studentId === selectedStudent.id) : [],
    [selectedStudent, renewalRequests],
  )

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="teal">Live Student Directory & Records</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          Manage Students ({students.length})
        </h1>
        <p className="text-sm text-[var(--is-text-muted)]">
          Inspect student borrowing limits (max {borrowCap} active books), overdue tracking (₹
          {dailyFine}/day fine), full circulation history, and account status.
        </p>
      </div>

      <Card className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          placeholder="Search name, code, or email..."
          icon={<Search className="h-4 w-4" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search students"
        />
        <Select
          aria-label="Filter by department"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
        >
          <option value="All">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
        <Select aria-label="Filter by year" value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="All">All Academic Years</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'suspended')}
        >
          <option value="all">All Account Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </Select>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching student records"
          description="Try clearing the search query or filters."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((stu) => {
            const stuLoans = transactions.filter((t) => t.studentId === stu.id)
            const activeLoans = stuLoans.filter((t) => t.status !== 'returned')
            const overdueCount = activeLoans.filter(
              (t) => computeLoanMetrics(t, dailyFine).effectiveStatus === 'overdue',
            ).length
            const resCount = reservations.filter(
              (r) =>
                r.studentId === stu.id &&
                (r.status === 'pending' || r.status === 'approved' || r.status === 'ready'),
            ).length

            return (
              <Card key={stu.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-[var(--is-text)]">
                      {stu.name}
                    </h2>
                    <p className="font-mono text-xs text-[var(--is-text-muted)]">
                      {stu.studentCode} · {stu.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {overdueCount > 0 ? (
                      <Badge variant="error">{overdueCount} overdue</Badge>
                    ) : null}
                    <Badge variant={stu.status === 'active' ? 'success' : 'error'}>
                      {stu.status}
                    </Badge>
                  </div>
                </div>

                <p className="text-xs text-[var(--is-text-secondary)]">
                  {stu.department} · {stu.academicYear} · Level: {stu.preferredDifficulty}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--is-border)] pt-3 text-xs">
                  <span className="text-[var(--is-text-muted)]">
                    Active:{' '}
                    <strong>
                      {activeLoans.length}/{borrowCap}
                    </strong>{' '}
                    · History: <strong>{stuLoans.length}</strong> · Holds:{' '}
                    <strong>{resCount}</strong>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setSelectedStudentId(stu.id)}
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>View Record & History</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const nextStatus = stu.status === 'active' ? 'suspended' : 'active'
                        setStudentAccountStatus(stu.id, nextStatus)
                        pushToast({
                          title:
                            nextStatus === 'suspended' ? 'Student suspended' : 'Student activated',
                          description: `${stu.name} is now ${nextStatus}.`,
                          tone: nextStatus === 'suspended' ? 'warning' : 'success',
                        })
                      }}
                    >
                      {stu.status === 'active' ? (
                        <>
                          <UserX className="h-3.5 w-3.5 text-brand-error" aria-hidden="true" />
                          <span>Suspend</span>
                        </>
                      ) : (
                        <>
                          <UserCheck
                            className="h-3.5 w-3.5 text-brand-success"
                            aria-hidden="true"
                          />
                          <span>Activate</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Student Full Record & Borrowing History Modal */}
      {selectedStudent ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Student record for ${selectedStudent.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        >
          <Card className="max-h-[90vh] w-full max-w-4xl space-y-5 overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--is-border)] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-[var(--is-text)]">
                    {selectedStudent.name}
                  </h2>
                  <Badge variant={selectedStudent.status === 'active' ? 'success' : 'error'}>
                    {selectedStudent.status}
                  </Badge>
                </div>
                <p className="mt-1 font-mono text-xs text-[var(--is-text-muted)]">
                  {selectedStudent.studentCode} · {selectedStudent.email} · Joined{' '}
                  {selectedStudent.joinedAt}
                </p>
                <p className="mt-1 text-xs text-[var(--is-text-secondary)]">
                  {selectedStudent.department} · {selectedStudent.academicYear} · Reading Level:{' '}
                  {selectedStudent.preferredDifficulty}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close student record"
                onClick={() => setSelectedStudentId(null)}
                className="cursor-pointer rounded-lg p-1.5 text-[var(--is-text-muted)] hover:bg-[var(--is-surface-muted)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Summary KPIs */}
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3">
                <span className="text-[11px] text-[var(--is-text-muted)]">Active Loans</span>
                <p className="font-display text-lg font-bold text-[var(--is-text)]">
                  {selectedLoans.filter((l) => l.status !== 'returned').length} / {borrowCap}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3">
                <span className="text-[11px] text-[var(--is-text-muted)]">Returned Books</span>
                <p className="font-display text-lg font-bold text-brand-success">
                  {selectedLoans.filter((l) => l.status === 'returned').length}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3">
                <span className="text-[11px] text-[var(--is-text-muted)]">Active Holds</span>
                <p className="font-display text-lg font-bold text-brand-warning">
                  {
                    selectedReservations.filter(
                      (r) =>
                        r.status === 'pending' || r.status === 'approved' || r.status === 'ready',
                    ).length
                  }
                </p>
              </div>
              <div className="rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3">
                <span className="text-[11px] text-[var(--is-text-muted)]">Overdue Fine</span>
                <p className="font-display text-lg font-bold text-brand-teal">₹{dailyFine}/day</p>
              </div>
            </div>

            {/* Borrowing History Table */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <BookOpen
                  className="h-4 w-4 text-brand-blue dark:text-[#E1B86A]"
                  aria-hidden="true"
                />
                <h3 className="font-display text-sm font-bold text-[var(--is-text)]">
                  Complete Borrowing History ({selectedLoans.length})
                </h3>
              </div>
              {selectedLoans.length === 0 ? (
                <p className="rounded-xl border border-[var(--is-border)] p-4 text-xs text-[var(--is-text-muted)]">
                  No borrowing history recorded yet for this student.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[var(--is-border)]">
                  <table className="w-full min-w-[620px] text-left text-xs">
                    <thead className="border-b border-[var(--is-border)] bg-[var(--is-surface-muted)] text-[var(--is-text-muted)] uppercase">
                      <tr>
                        <th className="px-3 py-2.5">Book</th>
                        <th className="px-3 py-2.5">Copy</th>
                        <th className="px-3 py-2.5">Borrowed</th>
                        <th className="px-3 py-2.5">Due</th>
                        <th className="px-3 py-2.5">Returned</th>
                        <th className="px-3 py-2.5">Renewals</th>
                        <th className="px-3 py-2.5">Status & Fine</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--is-border)]">
                      {selectedLoans.map((loan) => {
                        const bk = books.find((b) => b.id === loan.bookId)
                        const copy = copies.find((c) => c.id === loan.copyId)
                        const computed = computeLoanMetrics(loan, dailyFine)
                        return (
                          <tr key={loan.id}>
                            <td className="px-3 py-2.5 font-medium text-[var(--is-text)]">
                              {bk?.title ?? loan.bookId}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[var(--is-text-muted)]">
                              {copy?.accessionNumber ?? loan.copyId}
                            </td>
                            <td className="px-3 py-2.5">{loan.borrowedAt}</td>
                            <td className="px-3 py-2.5">{loan.dueAt}</td>
                            <td className="px-3 py-2.5">{loan.returnedAt ?? '—'}</td>
                            <td className="px-3 py-2.5">{loan.renewalCount ?? 0} / 2</td>
                            <td className="px-3 py-2.5">
                              <div className="flex flex-wrap items-center gap-1.5">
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
                                </Badge>
                                {computed.effectiveStatus === 'overdue' ? (
                                  <span className="text-[11px] text-brand-error">
                                    {computed.overdueDays}d · ₹{computed.fineInr}
                                  </span>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {selectedRenewals.length > 0 ? (
              <div className="space-y-2">
                <h3 className="font-display text-sm font-bold text-[var(--is-text)]">
                  Renewal Requests ({selectedRenewals.length})
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {selectedRenewals.map((rr) => {
                    const bk = books.find((b) => b.id === rr.bookId)
                    return (
                      <div
                        key={rr.id}
                        className="flex items-center justify-between rounded-xl border border-[var(--is-border)] px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-medium text-[var(--is-text)]">
                            {bk?.title ?? rr.bookId}
                          </p>
                          <p className="text-[var(--is-text-muted)]">
                            +{rr.requestedDays}d · {rr.createdAt}
                          </p>
                        </div>
                        <Badge
                          variant={
                            rr.status === 'approved'
                              ? 'success'
                              : rr.status === 'rejected'
                                ? 'error'
                                : 'warning'
                          }
                        >
                          {rr.status}
                        </Badge>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </Card>
        </div>
      ) : null}
    </div>
  )
}
