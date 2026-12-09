import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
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
import { Badge, Button, Card, CardHeader, CardTitle, Select } from '@/components/ui'
import { useLibraryStore } from '@/stores/useLibraryStore'

const COLORS = ['#2563EB', '#0D9488', '#06B6D4', '#F59E0B', '#DC2626']

/**
 * Page 31 — Analytics grounded in local demonstration inventory, loans, QR scans, and 3D routes.
 */
export function AnalyticsPage() {
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const transactions = useLibraryStore((state) => state.transactions)
  const reservations = useLibraryStore((state) => state.reservations)
  const qrScansCount = useLibraryStore((state) => state.qrScansCount)
  const navigationRoutesCount = useLibraryStore((state) => state.navigationRoutesCount)

  const [floorFilter, setFloorFilter] = useState('All')

  const floorCopies = useMemo(
    () => copies.filter((c) => (floorFilter === 'All' ? true : c.floorId === floorFilter)),
    [copies, floorFilter],
  )

  const availabilityData = useMemo(() => {
    const statuses = ['available', 'borrowed', 'reserved', 'maintenance', 'missing'] as const
    return statuses.map((status) => ({
      name: status,
      count: floorCopies.filter((c) => c.status === status).length,
    }))
  }, [floorCopies])

  const subjectCopyData = useMemo(() => {
    const map = new Map<string, number>()
    for (const copy of floorCopies) {
      const bk = books.find((b) => b.id === copy.bookId)
      if (!bk) continue
      map.set(bk.subject, (map.get(bk.subject) ?? 0) + 1)
    }
    return Array.from(map.entries())
      .map(([subject, count]) => ({ subject: subject.slice(0, 12), count }))
      .slice(0, 9)
  }, [floorCopies, books])

  const handleExportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Book Titles', String(books.length)],
      ['Filtered Copies', String(floorCopies.length)],
      ['Active / Total Transactions', String(transactions.length)],
      ['Reservations', String(reservations.length)],
      ['3D Navigation Routes Calculated', String(navigationRoutesCount)],
      ['QR Scans Logged', String(qrScansCount)],
    ]
    const csv = rows.map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'intellishelf-demo-analytics.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="cyan">Demonstration Metrics</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            Library Analytics
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Computed from local demonstration catalog, circulation, QR scan, and 3D navigation state
            (not live institutional telemetry).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            aria-label="Filter analytics by floor"
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value)}
            className="w-44"
          >
            <option value="All">All Floors</option>
            {layout.floors.map((f) => (
              <option key={f.id} value={f.id}>
                {f.shortName}
              </option>
            ))}
          </Select>
          <Button variant="primary" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">3D Routes Calculated</span>
          <p className="mt-1 font-display text-2xl font-bold text-brand-teal">
            {navigationRoutesCount}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">QR Scans Recorded</span>
          <p className="mt-1 font-display text-2xl font-bold text-brand-blue dark:text-[#E1B86A]">
            {qrScansCount}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Circulation Records</span>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--is-text)]">
            {transactions.length}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-[var(--is-text-muted)]">Reservation Holds</span>
          <p className="mt-1 font-display text-2xl font-bold text-brand-warning">
            {reservations.length}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Physical Copies by Subject</CardTitle>
          </CardHeader>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectCopyData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="subject" interval={0} tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  fill="#0D9488"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Inventory Availability Split</CardTitle>
          </CardHeader>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={availabilityData}
                  dataKey="count"
                  nameKey="name"
                  outerRadius={80}
                  innerRadius={45}
                  isAnimationActive={false}
                >
                  {availabilityData.map((item, idx) => (
                    <Cell key={item.name} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  )
}
