import { useMemo, useState, type FormEvent } from 'react'
import { CheckCircle2, QrCode, Repeat } from 'lucide-react'
import { AdminSubNav } from '@/components/layout/AdminSubNav'
import { Badge, Button, Card, Input, Select } from '@/components/ui'
import { decodeQRPayload } from '@/features/qr/qrCodec'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'

/**
 * Page 29 — Librarian Borrowing & Returns desk propagating directly to inventory availability.
 */
export function TransactionsPage() {
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const students = useLibraryStore((state) => state.students)
  const transactions = useLibraryStore((state) => state.transactions)
  const issueBookCopy = useLibraryStore((state) => state.issueBookCopy)
  const returnBookCopy = useLibraryStore((state) => state.returnBookCopy)
  const pushToast = useToastStore((state) => state.push)

  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id ?? '')
  const [selectedCopyId, setSelectedCopyId] = useState(
    () => copies.find((c) => c.status === 'available')?.id ?? copies[0]?.id ?? '',
  )
  const [qrInput, setQrInput] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'borrowed' | 'returned' | 'overdue'>(
    'all',
  )

  const availableCopies = useMemo(
    () => copies.filter((c) => c.status === 'available' || c.status === 'reserved'),
    [copies],
  )

  const filteredTxns = useMemo(
    () => transactions.filter((t) => (statusFilter === 'all' ? true : t.status === statusFilter)),
    [transactions, statusFilter],
  )

  const handleIssue = (event: FormEvent) => {
    event.preventDefault()
    const result = issueBookCopy(selectedStudentId, selectedCopyId)
    pushToast({
      title: result.ok ? 'Book issued (Demo)' : 'Issue blocked',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const handleApplyQR = () => {
    const decoded = decodeQRPayload(qrInput)
    if (!decoded.ok || decoded.payload.type !== 'book') {
      pushToast({
        title: 'Invalid Book QR',
        description: 'Scan or paste a valid IntelliShelf Book QR payload.',
        tone: 'error',
      })
      return
    }
    setSelectedCopyId(decoded.payload.copyId)
    pushToast({
      title: 'Copy selected from QR',
      description: decoded.payload.accessionNumber,
      tone: 'info',
    })
  }

  return (
    <div className="space-y-6">
      <AdminSubNav
        tabs={[
          { label: 'Borrow & Return', to: '/admin/transactions' },
          { label: 'Reservations', to: '/admin/reservations' },
        ]}
      />
      <div>
        <Badge variant="blue">Circulation Desk (Demo)</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          Borrowing & Returns
        </h1>
        <p className="text-sm text-[var(--is-text-muted)]">
          Issuing or returning a copy updates live availability across Explore Books, Book Details,
          and Student Dashboard.
        </p>
      </div>

      <Card className="space-y-4">
        <h2 className="font-display text-base font-bold text-[var(--is-text)]">
          Issue Physical Copy
        </h2>
        <form onSubmit={handleIssue} className="grid gap-3 md:grid-cols-4">
          <Select
            label="Student"
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.studentCode} — {s.name}
              </option>
            ))}
          </Select>

          <Select
            label="Available / Reserved Copy"
            value={selectedCopyId}
            onChange={(e) => setSelectedCopyId(e.target.value)}
          >
            {availableCopies.slice(0, 60).map((c) => {
              const bk = books.find((b) => b.id === c.bookId)
              return (
                <option key={c.id} value={c.id}>
                  {c.accessionNumber} ({c.status}) — {bk?.title ?? c.bookId}
                </option>
              )
            })}
          </Select>

          <div className="flex items-end gap-2">
            <Input
              label="Or Scan Book QR"
              placeholder="Paste Book QR..."
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
            />
            <Button type="button" variant="outline" onClick={handleApplyQR} aria-label="Apply QR">
              <QrCode className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="flex items-end">
            <Button type="submit" variant="primary" className="w-full">
              <Repeat className="h-4 w-4" aria-hidden="true" />
              <span>Issue Book</span>
            </Button>
          </div>
        </form>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-[var(--is-text)]">
          Transaction Ledger ({filteredTxns.length})
        </h2>
        <Select
          aria-label="Filter transactions"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | 'borrowed' | 'returned' | 'overdue')
          }
          className="w-44"
        >
          <option value="all">All Statuses</option>
          <option value="borrowed">Borrowed</option>
          <option value="overdue">Overdue</option>
          <option value="returned">Returned</option>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)]">
        <table className="w-full min-w-[740px] text-left text-sm">
          <thead className="border-b border-[var(--is-border)] bg-[var(--is-surface-muted)] text-xs text-[var(--is-text-muted)] uppercase">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Book</th>
              <th className="px-4 py-3">Copy</th>
              <th className="px-4 py-3">Due Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--is-border)]">
            {filteredTxns.map((txn) => {
              const stu = students.find((s) => s.id === txn.studentId)
              const bk = books.find((b) => b.id === txn.bookId)
              const copy = copies.find((c) => c.id === txn.copyId)
              return (
                <tr key={txn.id} className="hover:bg-[var(--is-surface-muted)]/40">
                  <td className="px-4 py-3 text-xs font-medium">{stu?.name ?? txn.studentId}</td>
                  <td className="px-4 py-3 text-xs">{bk?.title ?? txn.bookId}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {copy?.accessionNumber ?? txn.copyId}
                  </td>
                  <td className="px-4 py-3 text-xs">{txn.dueAt}</td>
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
                  <td className="px-4 py-3 text-right">
                    {txn.status !== 'returned' ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          const res = returnBookCopy(txn.id)
                          pushToast({
                            title: res.ok ? 'Copy returned' : 'Return error',
                            description: res.message,
                            tone: res.ok ? 'success' : 'error',
                          })
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Return</span>
                      </Button>
                    ) : (
                      <span className="text-xs text-[var(--is-text-muted)]">
                        Returned {txn.returnedAt}
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
