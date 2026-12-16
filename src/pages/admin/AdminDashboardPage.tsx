import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Bell,
  BookOpen,
  Boxes,
  CalendarClock,
  CheckCircle2,
  Compass,
  QrCode,
  Repeat,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge, Button, Card, CardHeader, CardTitle } from '@/components/ui'
import { isSupabaseConfigured } from '@/config/env'
import { computeLoanMetrics } from '@/features/books/circulationUtils'
import {
  fetchLibrarianAnalyticsSummary,
  type LibrarianAnalyticsSummary,
} from '@/services/supabase/adminService'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'

const STATUS_COLORS: Record<string, string> = {
  available: '#16A34A',
  borrowed: '#2563EB',
  reserved: '#F59E0B',
  maintenance: '#06B6D4',
  missing: '#DC2626',
}

/**
 * Page 22 — Live Librarian Dashboard backed by PostgreSQL analytics RPC, Realtime sync,
 * overdue tracking, pending renewal counts, and circulation shortcuts.
 */
export function AdminDashboardPage() {
  const supabaseReady = isSupabaseConfigured()
  const authRole = useAuthStore((state) => state.role)
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const transactions = useLibraryStore((state) => state.transactions)
  const reservations = useLibraryStore((state) => state.reservations)
  const renewalRequests = useLibraryStore((state) => state.renewalRequests)
  const students = useLibraryStore((state) => state.students)
  const settings = useLibraryStore((state) => state.settings)

  const [remoteStats, setRemoteStats] = useState<LibrarianAnalyticsSummary | null>(null)

  useEffect(() => {
    if (!supabaseReady || authRole !== 'librarian') return
    let active = true
    void fetchLibrarianAnalyticsSummary()
      .then((res) => {
        if (active) setRemoteStats(res)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [supabaseReady, authRole, copies, transactions, reservations, renewalRequests, students])

  const metrics = useMemo(() => {
    if (remoteStats) {
      return {
        totalTitles: remoteStats.totalTitles,
        totalCopies: remoteStats.totalCopies,
        available: remoteStats.availableCopies,
        borrowed: remoteStats.borrowedCopies,
        reserved: remoteStats.reservedCopies,
        maintenance: remoteStats.maintenanceCopies,
        missing: copies.filter((c) => c.status === 'missing').length,
        overdue: remoteStats.overdueLoans,
        activeStudents: remoteStats.activeStudents,
        pendingReservations: remoteStats.pendingReservations,
        pendingRenewals: remoteStats.pendingRenewals,
        dueTodayLoans: remoteStats.dueTodayLoans,
        remindersSent: remoteStats.remindersSent,
        dailyOverdueFineInr: remoteStats.dailyOverdueFineInr,
      }
    }

    const available = copies.filter((c) => c.status === 'available').length
    const borrowed = copies.filter((c) => c.status === 'borrowed').length
    const reserved = copies.filter((c) => c.status === 'reserved').length
    const maintenance = copies.filter((c) => c.status === 'maintenance').length
    const missing = copies.filter((c) => c.status === 'missing').length
    const dailyFine = settings.dailyOverdueFineInr ?? 0
    const overdue = transactions.filter(
      (t) => computeLoanMetrics(t, dailyFine).effectiveStatus === 'overdue',
    ).length
    const dueTodayLoans = transactions.filter(
      (t) => t.status !== 'returned' && computeLoanMetrics(t, dailyFine).daysRemaining === 0,
    ).length

    return {
      totalTitles: books.length,
      totalCopies: copies.length,
      available,
      borrowed,
      reserved,
      maintenance,
      missing,
      overdue,
      activeStudents: students.filter((s) => s.status === 'active').length,
      pendingReservations: reservations.filter(
        (r) => r.status === 'pending' || r.status === 'approved' || r.status === 'ready',
      ).length,
      pendingRenewals: renewalRequests.filter((rr) => rr.status === 'pending').length,
      dueTodayLoans,
      remindersSent: 0,
      dailyOverdueFineInr: dailyFine,
    }
  }, [
    remoteStats,
    books.length,
    copies,
    transactions,
    students,
    reservations,
    renewalRequests,
    settings,
  ])

  const statusChartData = useMemo(
    () => [
      { name: 'Available', value: metrics.available, color: STATUS_COLORS.available },
      { name: 'Borrowed', value: metrics.borrowed, color: STATUS_COLORS.borrowed },
      { name: 'Reserved', value: metrics.reserved, color: STATUS_COLORS.reserved },
      { name: 'Maintenance', value: metrics.maintenance, color: STATUS_COLORS.maintenance },
      { name: 'Missing', value: metrics.missing, color: STATUS_COLORS.missing },
    ],
    [metrics],
  )

  const subjectChartData = useMemo(() => {
    const counts = new Map<string, number>()
    for (const book of books) {
      counts.set(book.subject, (counts.get(book.subject) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .map(([subject, titles]) => ({
        subject: subject.length > 10 ? `${subject.slice(0, 9)}…` : subject,
        titles,
      }))
      .slice(0, 8)
  }, [books])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="teal">
            {supabaseReady ? 'Librarian Portal · Live PostgreSQL Telemetry' : 'Librarian Portal'}
          </Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            Librarian Dashboard
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Policy: {settings.defaultLoanDays}-day loan period · Max{' '}
            {Math.min(settings.maxBorrowLimit || 3, 3)} active books/student · ₹
            {metrics.dailyOverdueFineInr}/day overdue fine
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/transactions">
            <Button variant="primary" size="sm">
              <Repeat className="h-4 w-4" aria-hidden="true" />
              <span>QR Issue / Return</span>
            </Button>
          </Link>
          <Link to="/admin/notifications">
            <Button variant="outline" size="sm">
              <Bell className="h-4 w-4 text-brand-blue dark:text-[#E1B86A]" aria-hidden="true" />
              <span>Alert Center</span>
            </Button>
          </Link>
          <Link to="/admin/layout">
            <Button variant="outline" size="sm">
              <Compass className="h-4 w-4 text-brand-teal" aria-hidden="true" />
              <span>3D Layout Editor</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Summary Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <Card className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Book Titles</span>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--is-text)]">
            {metrics.totalTitles}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Physical Copies</span>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--is-text)]">
            {metrics.totalCopies}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Available Copies</span>
          <p className="mt-1 font-display text-2xl font-bold text-brand-success">
            {metrics.available}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Borrowed Copies</span>
          <p className="mt-1 font-display text-2xl font-bold text-brand-blue dark:text-[#E1B86A]">
            {metrics.borrowed}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Reserved Holds</span>
          <p className="mt-1 font-display text-2xl font-bold text-brand-warning">
            {metrics.pendingReservations}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Pending Renewals</span>
          <p className="mt-1 font-display text-2xl font-bold text-brand-cyan">
            {metrics.pendingRenewals}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Overdue Loans</span>
          <p className="mt-1 font-display text-2xl font-bold text-brand-error">{metrics.overdue}</p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Subject Title Distribution (Top 8)</CardTitle>
          </CardHeader>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="subject" interval={0} tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="titles"
                  fill="#D4A64F"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Physical Copy Status Breakdown</CardTitle>
          </CardHeader>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusChartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={82}
                  paddingAngle={3}
                  isAnimationActive={false}
                >
                  {statusChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent Transactions & Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              Recent Circulation Activity
            </h2>
            <Link
              to="/admin/transactions"
              className="text-xs font-semibold text-brand-blue hover:underline dark:text-[#E1B86A]"
            >
              View all →
            </Link>
          </div>
          <div className="space-y-2">
            {transactions.slice(0, 5).map((txn) => {
              const bk = books.find((b) => b.id === txn.bookId)
              const stu = students.find((s) => s.id === txn.studentId)
              const computed = computeLoanMetrics(txn, metrics.dailyOverdueFineInr)
              return (
                <div
                  key={txn.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--is-border)] px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[var(--is-text)]">{bk?.title ?? txn.bookId}</p>
                    <p className="text-[var(--is-text-muted)]">
                      {stu?.name ?? txn.studentId} · Due {txn.dueAt}
                    </p>
                  </div>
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
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="space-y-3 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-[var(--is-text)]">
            Quick Management Actions
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Link to="/admin/books">
              <Button variant="outline" size="sm" className="w-full justify-between">
                <span className="flex items-center gap-2">
                  <BookOpen
                    className="h-3.5 w-3.5 text-brand-blue dark:text-[#E1B86A]"
                    aria-hidden="true"
                  />
                  <span>Manage Books</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/admin/copies">
              <Button variant="outline" size="sm" className="w-full justify-between">
                <span className="flex items-center gap-2">
                  <Boxes className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                  <span>Physical Copies</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/admin/qr">
              <Button variant="outline" size="sm" className="w-full justify-between">
                <span className="flex items-center gap-2">
                  <QrCode className="h-3.5 w-3.5 text-brand-cyan" aria-hidden="true" />
                  <span>QR Generator</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/admin/reservations">
              <Button variant="outline" size="sm" className="w-full justify-between">
                <span className="flex items-center gap-2">
                  <CalendarClock className="h-3.5 w-3.5 text-brand-warning" aria-hidden="true" />
                  <span>Reservations ({metrics.pendingReservations})</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </div>
          <div className="space-y-1.5 rounded-xl bg-[var(--is-surface-muted)] p-3 text-xs text-[var(--is-text-muted)]">
            <p className="flex items-center gap-1.5 font-medium text-[var(--is-text)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-brand-success" aria-hidden="true" />
              <span>{metrics.activeStudents} active student accounts</span>
            </p>
            <p className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
              <span>
                {metrics.dueTodayLoans} due today · {metrics.remindersSent} scheduled reminders
                logged
              </span>
            </p>
            {metrics.overdue > 0 ? (
              <p className="flex items-center gap-1.5 text-brand-error">
                <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{metrics.overdue} overdue copy requires return follow-up (₹0 fine)</span>
              </p>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  )
}
