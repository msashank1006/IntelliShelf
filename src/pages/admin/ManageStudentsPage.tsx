import { useMemo, useState } from 'react'
import { Search, UserCheck, UserX } from 'lucide-react'
import { Badge, Button, Card, Input, Select } from '@/components/ui'
import { useLibraryStore } from '@/stores/useLibraryStore'

/**
 * Page 25 — Demonstration student directory with department/year filters and activity summaries.
 */
export function ManageStudentsPage() {
  const students = useLibraryStore((state) => state.students)
  const transactions = useLibraryStore((state) => state.transactions)
  const reservations = useLibraryStore((state) => state.reservations)
  const updateStudentProfile = useLibraryStore((state) => state.updateStudentProfile)

  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('All')
  const [year, setYear] = useState('All')

  const departments = Array.from(new Set(students.map((s) => s.department)))
  const years = Array.from(new Set(students.map((s) => s.academicYear)))

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return students.filter((s) => {
      const matchDept = department === 'All' || s.department === department
      const matchYear = year === 'All' || s.academicYear === year
      const matchQ =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      return matchDept && matchYear && matchQ
    })
  }, [students, department, year, query])

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">Demonstration Directory</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          Manage Students ({students.length})
        </h1>
        <p className="text-sm text-[var(--is-text-muted)]">
          Fictional demonstration student accounts used to preview borrowing, reservations, and
          personalization.
        </p>
      </div>

      <Card className="grid gap-3 p-4 sm:grid-cols-3">
        <Input
          placeholder="Search student name or ID..."
          icon={<Search className="h-4 w-4" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select value={department} onChange={(e) => setDepartment(e.target.value)}>
          <option value="All">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
        <Select value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="All">All Academic Years</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Select>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((stu) => {
          const borrowedCount = transactions.filter(
            (t) => t.studentId === stu.id && t.status !== 'returned',
          ).length
          const resCount = reservations.filter((r) => r.studentId === stu.id).length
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
                <Badge variant={stu.status === 'active' ? 'success' : 'error'}>{stu.status}</Badge>
              </div>
              <p className="text-xs text-[var(--is-text-secondary)]">
                {stu.department} · {stu.academicYear} · Level: {stu.preferredDifficulty}
              </p>
              <div className="flex items-center justify-between border-t border-[var(--is-border)] pt-3 text-xs">
                <span className="text-[var(--is-text-muted)]">
                  Active Loans: <strong>{borrowedCount}</strong> · Reservations:{' '}
                  <strong>{resCount}</strong>
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    updateStudentProfile(stu.id, {
                      status: stu.status === 'active' ? 'suspended' : 'active',
                    })
                  }
                >
                  {stu.status === 'active' ? (
                    <>
                      <UserX className="h-3.5 w-3.5 text-brand-error" aria-hidden="true" />
                      <span>Suspend (Demo)</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-3.5 w-3.5 text-brand-success" aria-hidden="true" />
                      <span>Activate</span>
                    </>
                  )}
                </Button>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
