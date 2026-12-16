import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  FileUp,
  QrCode,
  Repeat,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { AdminSubNav } from '@/components/layout/AdminSubNav'
import { Badge, Button, Card, Input, Select } from '@/components/ui'
import { computeLoanMetrics } from '@/features/books/circulationUtils'
import { decodeQRPayload } from '@/features/qr/qrCodec'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'

/**
 * Page 29 — Librarian QR-based Borrowing, Returns & Renewal Approval Desk.
 */
export function TransactionsPage() {
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const students = useLibraryStore((state) => state.students)
  const transactions = useLibraryStore((state) => state.transactions)
  const renewalRequests = useLibraryStore((state) => state.renewalRequests)
  const settings = useLibraryStore((state) => state.settings)
  const issueBookCopy = useLibraryStore((state) => state.issueBookCopy)
  const returnBookCopy = useLibraryStore((state) => state.returnBookCopy)
  const returnBookCopyByQr = useLibraryStore((state) => state.returnBookCopyByQr)
  const reviewRenewalRequest = useLibraryStore((state) => state.reviewRenewalRequest)
  const pushToast = useToastStore((state) => state.push)

  const [searchParams] = useSearchParams()
  const [circulationMode, setCirculationMode] = useState<'issue' | 'return'>(() =>
    searchParams.get('mode') === 'return' ? 'return' : 'issue',
  )
  const [selectedStudentIdDraft, setSelectedStudentId] = useState('')
  const [selectedCopyIdDraft, setSelectedCopyId] = useState('')
  const [qrInput, setQrInput] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'borrowed' | 'returned' | 'overdue'>(
    'all',
  )
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const scannerRef = useRef<Html5Qrcode | null>(null)

  const borrowCap = Math.min(settings.maxBorrowLimit || 3, 3)
  const loanDays = settings.defaultLoanDays || 14
  const dailyFine = settings.dailyOverdueFineInr ?? 0

  const selectedStudentId = selectedStudentIdDraft || students[0]?.id || ''
  const selectedCopyId =
    selectedCopyIdDraft || copies.find((c) => c.status === 'available')?.id || copies[0]?.id || ''

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop()
        }
        scannerRef.current.clear()
      } catch {
        // Ignore teardown issues
      }
      scannerRef.current = null
    }
    setCameraActive(false)
  }

  useEffect(() => {
    return () => {
      void stopCamera()
    }
  }, [])

  const availableCopies = useMemo(
    () => copies.filter((c) => c.status === 'available' || c.status === 'reserved'),
    [copies],
  )

  const selectedStudent = students.find((s) => s.id === selectedStudentId) ?? null
  const selectedStudentActiveCount = useMemo(
    () =>
      transactions.filter((t) => t.studentId === selectedStudentId && t.status !== 'returned')
        .length,
    [transactions, selectedStudentId],
  )

  const pendingRenewals = useMemo(
    () => renewalRequests.filter((rr) => rr.status === 'pending'),
    [renewalRequests],
  )

  const filteredTxns = useMemo(
    () =>
      transactions.filter((t) => {
        if (statusFilter === 'all') return true
        return computeLoanMetrics(t, dailyFine).effectiveStatus === statusFilter
      }),
    [transactions, statusFilter, dailyFine],
  )

  const handleIssue = (event: FormEvent) => {
    event.preventDefault()
    if (!selectedStudentId || !selectedCopyId) {
      pushToast({
        title: 'Selection required',
        description: 'Select both a student and a physical copy.',
        tone: 'warning',
      })
      return
    }
    const result = issueBookCopy(selectedStudentId, selectedCopyId)
    pushToast({
      title: result.ok ? 'Book issued' : 'Issue blocked',
      description: result.message,
      tone: result.ok ? 'success' : 'error',
    })
  }

  const processQrText = (rawValue: string) => {
    const clean = rawValue.trim()
    if (!clean) return
    setQrInput(clean)

    const decoded = decodeQRPayload(clean)
    if (decoded.ok && decoded.payload.type === 'book') {
      const bookQr = decoded.payload
      const targetCopy = copies.find(
        (c) => c.id === bookQr.copyId || c.accessionNumber === bookQr.accessionNumber,
      )
      if (!targetCopy) {
        pushToast({
          title: 'Copy not found',
          description: `No physical copy matches ${bookQr.accessionNumber}.`,
          tone: 'error',
        })
        return
      }

      if (circulationMode === 'return') {
        const res = returnBookCopyByQr(targetCopy.qrCodeValue || targetCopy.accessionNumber)
        pushToast({
          title: res.ok ? 'QR Return processed' : 'QR Return blocked',
          description: res.message,
          tone: res.ok ? 'success' : 'error',
        })
      } else {
        setSelectedCopyId(targetCopy.id)
        pushToast({
          title: 'Copy selected from QR',
          description: `${targetCopy.accessionNumber} (${targetCopy.status}) ready to issue.`,
          tone: 'info',
        })
      }
      return
    }

    // Fallback: match raw accession number or qr_identifier directly
    const directCopy = copies.find(
      (c) => c.qrCodeValue === clean || c.accessionNumber === clean || c.id === clean,
    )
    if (directCopy) {
      if (circulationMode === 'return') {
        const res = returnBookCopyByQr(clean)
        pushToast({
          title: res.ok ? 'QR Return processed' : 'QR Return blocked',
          description: res.message,
          tone: res.ok ? 'success' : 'error',
        })
      } else {
        setSelectedCopyId(directCopy.id)
        pushToast({
          title: 'Copy selected',
          description: `${directCopy.accessionNumber} (${directCopy.status}) selected.`,
          tone: 'info',
        })
      }
      return
    }

    pushToast({
      title: 'Unrecognized Book QR',
      description: 'Scan a valid IntelliShelf Book Copy QR or accession code.',
      tone: 'error',
    })
  }

  const handleStartCamera = async () => {
    setCameraError(null)
    try {
      const devices = await Html5Qrcode.getCameras()
      if (devices.length === 0) {
        setCameraError('No camera detected. Upload a QR image or paste the QR payload.')
        return
      }
      const scanner = new Html5Qrcode('admin-circulation-qr-viewport')
      scannerRef.current = scanner
      await scanner.start(
        devices[0].id,
        { fps: 10, qrbox: { width: 200, height: 200 } },
        (decodedText) => {
          processQrText(decodedText)
          void stopCamera()
        },
        () => {},
      )
      setCameraActive(true)
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Unable to start camera scanner.')
      await stopCamera()
    }
  }

  const handleQrFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const helper = new Html5Qrcode('admin-circulation-qr-file')
      const text = await helper.scanFile(file, true)
      helper.clear()
      processQrText(text)
    } catch {
      pushToast({
        title: 'QR decode failed',
        description: 'Could not read a valid Book QR from the uploaded image.',
        tone: 'error',
      })
    }
    event.target.value = ''
  }

  const issueBlockedReason = useMemo(() => {
    if (!selectedStudent) return null
    if (selectedStudent.status !== 'active') return 'Student account is suspended.'
    if (selectedStudentActiveCount >= borrowCap) {
      return `Active limit reached (${selectedStudentActiveCount}/${borrowCap} books).`
    }
    return null
  }, [selectedStudent, selectedStudentActiveCount, borrowCap])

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
          <Badge variant="teal">QR Circulation & Policy Enforcement</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            Borrowing, Returns & Renewals
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            {loanDays}-day loan period · Max {borrowCap} active books/student · ₹{dailyFine}/day
            overdue fine · Database-enforced limits.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)] p-1">
          <button
            type="button"
            onClick={() => setCirculationMode('issue')}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              circulationMode === 'issue'
                ? 'bg-brand-blue text-white'
                : 'text-[var(--is-text-muted)] hover:text-[var(--is-text)]'
            }`}
          >
            QR Issue Mode
          </button>
          <button
            type="button"
            onClick={() => setCirculationMode('return')}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              circulationMode === 'return'
                ? 'bg-brand-teal text-white'
                : 'text-[var(--is-text-muted)] hover:text-[var(--is-text)]'
            }`}
          >
            QR Return Mode
          </button>
        </div>
      </div>

      {/* QR Circulation Desk */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              {circulationMode === 'issue'
                ? 'Issue Physical Copy (14-Day Loan)'
                : 'Return Physical Copy via QR'}
            </h2>
            <Badge variant={circulationMode === 'issue' ? 'blue' : 'teal'}>
              {circulationMode === 'issue' ? 'Check-Out' : 'Check-In'}
            </Badge>
          </div>

          {circulationMode === 'issue' ? (
            <form onSubmit={handleIssue} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  label="Student"
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.studentCode} — {s.name} ({s.status})
                    </option>
                  ))}
                </Select>

                <Select
                  label="Available / Reserved Copy"
                  value={selectedCopyId}
                  onChange={(e) => setSelectedCopyId(e.target.value)}
                >
                  {availableCopies.slice(0, 80).map((c) => {
                    const bk = books.find((b) => b.id === c.bookId)
                    return (
                      <option key={c.id} value={c.id}>
                        {c.accessionNumber} ({c.status}) — {bk?.title ?? c.bookId}
                      </option>
                    )
                  })}
                </Select>
              </div>

              {selectedStudent ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] px-3.5 py-2.5 text-xs">
                  <span>
                    Active Books:{' '}
                    <strong>
                      {selectedStudentActiveCount} / {borrowCap}
                    </strong>{' '}
                    · Status: <strong>{selectedStudent.status}</strong>
                  </span>
                  <span className="text-[var(--is-text-muted)]">
                    Due in {loanDays} days · ₹{dailyFine}/day fine
                  </span>
                </div>
              ) : null}

              {issueBlockedReason ? (
                <div className="flex items-center gap-2 rounded-xl border border-brand-error/35 bg-brand-error/10 px-3 py-2 text-xs font-medium text-brand-error">
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{issueBlockedReason}</span>
                </div>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                disabled={Boolean(issueBlockedReason) || !selectedCopyId}
              >
                <Repeat className="h-4 w-4" aria-hidden="true" />
                <span>Issue Physical Copy</span>
              </Button>
            </form>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[var(--is-text-muted)]">
                Scan or paste a borrowed copy&apos;s QR code or accession number to check it in
                immediately and release it back to the shelf (or next reservation).
              </p>
              <div className="flex gap-2">
                <Input
                  label="Book Copy QR / Accession"
                  placeholder="INTELLISHELF:... or IS-A1-0001"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                />
                <div className="flex items-end">
                  <Button type="button" variant="secondary" onClick={() => processQrText(qrInput)}>
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Process Return</span>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Camera & Image QR Scanner */}
        <Card className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[var(--is-text)]">
              Desk QR Scanner
            </h2>
            {!cameraActive ? (
              <Button size="sm" variant="outline" onClick={handleStartCamera}>
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Start Camera</span>
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={stopCamera}>
                <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stop</span>
              </Button>
            )}
          </div>

          <div className="relative flex min-h-36 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[var(--is-border-strong)] bg-slate-950/90 p-3 text-center text-white">
            <div id="admin-circulation-qr-viewport" className="w-full" />
            {!cameraActive ? (
              <div className="pointer-events-none flex flex-col items-center gap-1.5 text-xs text-slate-300">
                <QrCode className="h-7 w-7 text-brand-cyan" aria-hidden="true" />
                <span>
                  {circulationMode === 'issue'
                    ? 'Scan Book QR to select copy'
                    : 'Scan Book QR for instant return'}
                </span>
              </div>
            ) : null}
          </div>
          <div id="admin-circulation-qr-file" className="hidden" />
          {cameraError ? <p className="text-xs text-brand-error">{cameraError}</p> : null}

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] px-3 py-2 text-xs font-semibold text-[var(--is-text)] hover:border-brand-blue">
              <FileUp className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
              <span>Upload QR Image</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleQrFileUpload}
                className="sr-only"
              />
            </label>
            <div className="flex flex-1 gap-1.5">
              <Input
                placeholder="Paste QR..."
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                aria-label="Paste Book QR payload"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => processQrText(qrInput)}
                aria-label="Apply Book QR"
              >
                Apply
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Pending Renewal Requests Queue */}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-brand-cyan" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              Renewal Requests ({pendingRenewals.length} pending)
            </h2>
          </div>
          <span className="text-xs text-[var(--is-text-muted)]">
            Librarian approval required · Max 2 renewals per loan
          </span>
        </div>

        {pendingRenewals.length === 0 ? (
          <p className="text-xs text-[var(--is-text-muted)]">
            No pending student renewal requests right now.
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
                      <Badge variant="warning">+{req.requestedDays} days</Badge>
                    </div>
                    <p className="text-[var(--is-text-secondary)]">
                      Student: <strong>{stu?.name ?? req.studentId}</strong> · Current Due:{' '}
                      {loan?.dueAt ?? '—'} · Renewals used: {loan?.renewalCount ?? 0}/2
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
                          title: res.ok ? 'Renewal approved' : 'Approval failed',
                          description: res.message,
                          tone: res.ok ? 'success' : 'error',
                        })
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Approve (+{req.requestedDays}d)</span>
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

      {/* Transaction Ledger */}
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
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-[var(--is-border)] bg-[var(--is-surface-muted)] text-xs text-[var(--is-text-muted)] uppercase">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Book</th>
              <th className="px-4 py-3">Copy</th>
              <th className="px-4 py-3">Due Date</th>
              <th className="px-4 py-3">Renewals</th>
              <th className="px-4 py-3">Status & Fine</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--is-border)]">
            {filteredTxns.map((txn) => {
              const stu = students.find((s) => s.id === txn.studentId)
              const bk = books.find((b) => b.id === txn.bookId)
              const copy = copies.find((c) => c.id === txn.copyId)
              const computed = computeLoanMetrics(txn, dailyFine)
              return (
                <tr key={txn.id} className="hover:bg-[var(--is-surface-muted)]/40">
                  <td className="px-4 py-3 text-xs font-medium">{stu?.name ?? txn.studentId}</td>
                  <td className="px-4 py-3 text-xs">{bk?.title ?? txn.bookId}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {copy?.accessionNumber ?? txn.copyId}
                  </td>
                  <td className="px-4 py-3 text-xs">{txn.dueAt}</td>
                  <td className="px-4 py-3 text-xs">{txn.renewalCount ?? 0} / 2</td>
                  <td className="px-4 py-3">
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
                        <span className="text-[11px] font-medium text-brand-error">
                          {computed.overdueDays}d · ₹{computed.fineInr}
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {computed.effectiveStatus !== 'returned' ? (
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
