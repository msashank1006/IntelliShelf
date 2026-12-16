import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Bell,
  BookOpen,
  BookPlus,
  CheckCircle2,
  Clock,
  Repeat,
  RotateCcw,
  Search,
  ShieldCheck,
  TriangleAlert,
  Users,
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
import {
  AnimatedCounter,
  Badge,
  BentoCard,
  Button,
  CardHeader,
  CardTitle,
  InteractiveLibraryCalendar,
  Skeleton,
} from '@/components/ui'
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
  reserved: '#D4A64F',
  maintenance: '#1D6B52',
  missing: '#DC2626',
}

/**
 * Page 22 — Dedicated Library Staff Operational Dashboard featuring Dashboard V22 bento layout,
 * animated live PostgreSQL counters, upcoming return calendar, and functional circulation shortcuts.
 */
export function AdminDashboardPage() {
  const supabaseReady = isSupabaseConfigured()
  const authRole = useAuthStore((state) => state.role)
  const authProfile = useAuthStore((state) => state.profile)
  const librarianProfile = useAuthStore((state) => state.librarianProfile)
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const transactions = useLibraryStore((state) => state.transactions)
  const reservations = useLibraryStore((state) => state.reservations)
  const renewalRequests = useLibraryStore((state) => state.renewalRequests)
  const students = useLibraryStore((state) => state.students)
  const settings = useLibraryStore((state) => state.settings)
  const backendSyncStatus = useLibraryStore((state) => state.backendSyncStatus)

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
    const dailyFine = remoteStats?.dailyOverdueFineInr ?? settings.dailyOverdueFineInr ?? 0
    const computedDueWithin5 = transactions.filter((t) => {
      if (t.status === 'returned' || t.returnedAt) return false
      const m = computeLoanMetrics(t, dailyFine)
      return m.daysRemaining >= 0 && m.daysRemaining <= 5
    }).length
    const computedDueToday = transactions.filter(
      (t) =>
        t.status !== 'returned' &&
        !t.returnedAt &&
        computeLoanMetrics(t, dailyFine).daysRemaining === 0,
    ).length
    const computedOverdue = transactions.filter(
      (t) => computeLoanMetrics(t, dailyFine).effectiveStatus === 'overdue',
    ).length

    if (remoteStats) {
      return {
        totalStudents: remoteStats.totalStudents ?? students.length,
        activeStudents: remoteStats.activeStudents,
        totalTitles: remoteStats.totalTitles,
        totalCopies: remoteStats.totalCopies,
        available: remoteStats.availableCopies,
        borrowed: remoteStats.borrowedCopies,
        reserved: remoteStats.reservedCopies,
        maintenance: remoteStats.maintenanceCopies,
        missing: copies.filter((c) => c.status === 'missing').length,
        dueWithin5Days: remoteStats.dueWithin5DaysLoans ?? computedDueWithin5,
        dueTodayLoans: remoteStats.dueTodayLoans ?? computedDueToday,
        overdue: remoteStats.overdueLoans ?? computedOverdue,
        pendingReservations: remoteStats.pendingReservations,
        pendingRenewals: remoteStats.pendingRenewals,
        remindersSent: remoteStats.remindersSent,
        dailyOverdueFineInr: dailyFine,
      }
    }

    return {
      totalStudents: students.length,
      activeStudents: students.filter((s) => s.status === 'active').length,
      totalTitles: books.length,
      totalCopies: copies.length,
      available: copies.filter((c) => c.status === 'available').length,
      borrowed: copies.filter((c) => c.status === 'borrowed').length,
      reserved: copies.filter((c) => c.status === 'reserved').length,
      maintenance: copies.filter((c) => c.status === 'maintenance').length,
      missing: copies.filter((c) => c.status === 'missing').length,
      dueWithin5Days: computedDueWithin5,
      dueTodayLoans: computedDueToday,
      overdue: computedOverdue,
      pendingReservations: reservations.filter(
        (r) => r.status === 'pending' || r.status === 'approved' || r.status === 'ready',
      ).length,
      pendingRenewals: renewalRequests.filter((rr) => rr.status === 'pending').length,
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
    settings.dailyOverdueFineInr,
  ])

  const statusChartData = useMemo(
    () => [
      { name: 'Available', value: metrics.available, color: STATUS_COLORS.available },
      { name: 'Issued', value: metrics.borrowed, color: STATUS_COLORS.borrowed },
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

  const isLoading = supabaseReady && backendSyncStatus === 'syncing' && books.length === 0

  return (
    <div className="space-y-6">
      {/* Staff Welcome Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#1E4F3D] bg-gradient-to-br from-[#0B3528] via-[#103F30] to-[#08241B] px-6 py-6 text-[#F5EDDF] shadow-[var(--is-shadow-md)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal">
                {supabaseReady ? 'Live PostgreSQL Operations' : 'Library Staff Operations'}
              </Badge>
              {librarianProfile?.staff_code ? (
                <span className="rounded-full border border-[#D4A64F]/40 bg-[#D4A64F]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#E1B86A]">
                  {librarianProfile.staff_code} · {librarianProfile.title}
                </span>
              ) : null}
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome, {authProfile?.full_name ?? 'Library Staff'}
            </h1>
            <p className="text-xs text-[#D4DFD5] sm:text-sm">
              {settings.defaultLoanDays}-day borrowing period · Max{' '}
              {Math.min(settings.maxBorrowLimit || 3, 3)} active books/student · ₹
              {metrics.dailyOverdueFineInr}/day overdue fine
            </p>
          </div>

          {/* Functional Operational Shortcuts */}
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/transactions">
              <Button variant="secondary" size="sm">
                <Repeat className="h-4 w-4" aria-hidden="true" />
                <span>Issue Book</span>
              </Button>
            </Link>
            <Link to="/admin/transactions?mode=return">
              <Button
                variant="outline"
                size="sm"
                className="border-[#D4A64F]/50 bg-white/10 text-[#F5EDDF] hover:bg-white/15"
              >
                <RotateCcw className="h-4 w-4 text-[#E1B86A]" aria-hidden="true" />
                <span>Return Book</span>
              </Button>
            </Link>
            <Link to="/admin/books?action=add">
              <Button
                variant="outline"
                size="sm"
                className="border-[#285A48] bg-white/10 text-[#F5EDDF] hover:bg-white/15"
              >
                <BookPlus className="h-4 w-4" aria-hidden="true" />
                <span>Add Book</span>
              </Button>
            </Link>
            <Link to="/admin/students">
              <Button
                variant="outline"
                size="sm"
                className="border-[#285A48] bg-white/10 text-[#F5EDDF] hover:bg-white/15"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Search Students</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Bento KPI Grid (All 8 Required Live Staff Counters) */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <BentoCard index={0} className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--is-text-muted)]">
              <span>Total Students</span>
              <Users className="h-4 w-4 text-brand-teal" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--is-text)]">
              <AnimatedCounter value={metrics.totalStudents} />
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--is-text-muted)]">
              {metrics.activeStudents} active borrowers
            </p>
          </BentoCard>

          <BentoCard index={1} className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--is-text-muted)]">
              <span>Titles &amp; Physical Copies</span>
              <BookOpen className="h-4 w-4 text-[#D4A64F]" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--is-text)]">
              <AnimatedCounter value={metrics.totalTitles} />{' '}
              <span className="text-sm font-medium text-[var(--is-text-muted)]">
                / <AnimatedCounter value={metrics.totalCopies} /> copies
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--is-text-muted)]">
              Catalog &amp; shelf inventory
            </p>
          </BentoCard>

          <BentoCard index={2} className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--is-text-muted)]">
              <span>Available Books</span>
              <CheckCircle2 className="h-4 w-4 text-brand-success" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-brand-success">
              <AnimatedCounter value={metrics.available} />
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--is-text-muted)]">
              Ready for desk issue or hold
            </p>
          </BentoCard>

          <BentoCard index={3} className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--is-text-muted)]">
              <span>Currently Issued</span>
              <Repeat className="h-4 w-4 text-brand-blue dark:text-[#E1B86A]" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-brand-blue dark:text-[#E1B86A]">
              <AnimatedCounter value={metrics.borrowed} />
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--is-text-muted)]">
              {metrics.reserved} reserved holds
            </p>
          </BentoCard>

          <BentoCard index={4} className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--is-text-muted)]">
              <span>Due Within 5 Days</span>
              <Clock className="h-4 w-4 text-brand-teal" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-brand-teal">
              <AnimatedCounter value={metrics.dueWithin5Days} />
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--is-text-muted)]">
              5d / 1d reminder window
            </p>
          </BentoCard>

          <BentoCard index={5} className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--is-text-muted)]">
              <span>Due Today</span>
              <Bell className="h-4 w-4 text-brand-warning" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-brand-warning">
              <AnimatedCounter value={metrics.dueTodayLoans} />
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--is-text-muted)]">
              Scheduled desk returns today
            </p>
          </BentoCard>

          <BentoCard index={6} className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--is-text-muted)]">
              <span>Overdue Books</span>
              <TriangleAlert className="h-4 w-4 text-brand-error" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-brand-error">
              <AnimatedCounter value={metrics.overdue} />
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--is-text-muted)]">
              ₹{metrics.dailyOverdueFineInr}/day overdue fine
            </p>
          </BentoCard>

          <BentoCard index={7} className="p-4">
            <div className="flex items-center justify-between text-xs text-[var(--is-text-muted)]">
              <span>Pending Renewals</span>
              <ShieldCheck className="h-4 w-4 text-[#D4A64F]" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--is-text)]">
              <AnimatedCounter value={metrics.pendingRenewals} />
            </p>
            <Link
              to="/admin/renewals"
              className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-blue hover:underline dark:text-[#E1B86A]"
            >
              <span>Review requests</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </BentoCard>
        </div>
      )}

      {/* Bento Row 2: Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <BentoCard index={2} className="p-6 lg:col-span-7">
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
        </BentoCard>

        <BentoCard index={3} className="p-6 lg:col-span-5">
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
        </BentoCard>
      </div>

      {/* Bento Row 3: Recent Transactions + Interactive Upcoming Return Calendar */}
      <div className="grid gap-6 lg:grid-cols-12">
        <BentoCard index={4} className="space-y-3 p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              Recent Circulation Transactions
            </h2>
            <Link
              to="/admin/transactions"
              className="text-xs font-semibold text-brand-blue hover:underline dark:text-[#E1B86A]"
            >
              Open Issue &amp; Return →
            </Link>
          </div>
          <div className="space-y-2">
            {transactions.slice(0, 6).map((txn) => {
              const bk = books.find((b) => b.id === txn.bookId)
              const stu = students.find((s) => s.id === txn.studentId)
              const computed = computeLoanMetrics(txn, metrics.dailyOverdueFineInr)
              return (
                <div
                  key={txn.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--is-border)] px-3 py-2 text-xs transition-colors hover:bg-[var(--is-surface-muted)]/60"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--is-text)]">
                      {bk?.title ?? txn.bookId}
                    </p>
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
        </BentoCard>

        <div className="lg:col-span-5">
          <InteractiveLibraryCalendar
            title="Upcoming Return Calendar"
            transactions={transactions}
            books={books}
            students={students}
            dailyFineInr={metrics.dailyOverdueFineInr}
            showBorrower
          />
        </div>
      </div>
    </div>
  )
}
