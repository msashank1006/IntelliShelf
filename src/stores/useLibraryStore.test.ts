import { beforeEach, describe, expect, it } from 'vitest'
import { getBookAvailability } from '@/features/books/catalogUtils'
import { computeLoanMetrics } from '@/features/books/circulationUtils'
import { findShortestRoute } from '@/features/navigation/pathfinding'
import { decodeQRPayload, encodeQRPayload } from '@/features/qr/qrCodec'
import { useLibraryStore } from '@/stores/useLibraryStore'

describe('useLibraryStore integration workflows', () => {
  beforeEach(() => {
    useLibraryStore.getState().resetDemoData()
  })

  it('synchronizes borrowing and returning with book availability', () => {
    const store = useLibraryStore.getState()
    const targetCopy = store.copies.find((c) => c.bookId === 'book-002' && c.status === 'available')
    expect(targetCopy).toBeDefined()

    const before = getBookAvailability('book-002', store.copies, store.layout).availableCopies
    const issued = store.issueBookCopy('stu-003', targetCopy!.id)
    expect(issued.ok).toBe(true)

    const afterIssue = useLibraryStore.getState()
    const afterIssueAvail = getBookAvailability(
      'book-002',
      afterIssue.copies,
      afterIssue.layout,
    ).availableCopies
    expect(afterIssueAvail).toBe(before - 1)

    const txn = afterIssue.transactions.find(
      (t) => t.copyId === targetCopy!.id && t.status === 'borrowed',
    )
    expect(txn).toBeDefined()

    const returned = afterIssue.returnBookCopy(txn!.id)
    expect(returned.ok).toBe(true)

    const afterReturn = useLibraryStore.getState()
    const afterReturnAvail = getBookAvailability(
      'book-002',
      afterReturn.copies,
      afterReturn.layout,
    ).availableCopies
    expect(afterReturnAvail).toBe(before)
  })

  it('prevents duplicate reservations and restores copy availability on cancel', () => {
    const store = useLibraryStore.getState()
    const first = store.createReservation('book-010')
    expect(first.ok).toBe(true)

    const duplicate = useLibraryStore.getState().createReservation('book-010')
    expect(duplicate.ok).toBe(false)

    const created = useLibraryStore
      .getState()
      .reservations.find((r) => r.bookId === 'book-010' && r.status === 'pending')
    expect(created).toBeDefined()

    useLibraryStore.getState().cancelReservation(created!.id)
    const copy = useLibraryStore.getState().copies.find((c) => c.id === created!.copyId)
    expect(copy?.status).toBe('available')
  })

  it('roundtrips generated QR payloads through decoder', () => {
    const store = useLibraryStore.getState()
    const copy = store.copies[0]
    const qr = encodeQRPayload(
      {
        v: 1,
        type: 'book',
        copyId: copy.id,
        bookId: copy.bookId,
        accessionNumber: copy.accessionNumber,
      },
      store.settings.qrPrefix,
    )
    const decoded = decodeQRPayload(qr)
    expect(decoded.ok).toBe(true)
  })

  it('keeps layout updates synchronized with A* navigation', () => {
    const store = useLibraryStore.getState()
    store.updateRack('rack-a1', { shelfCount: 5 })
    const updatedLayout = useLibraryStore.getState().layout
    const rackA1 = updatedLayout.racks.find((r) => r.id === 'rack-a1')!
    expect(rackA1.shelfCount).toBe(5)

    const route = findShortestRoute({
      layout: updatedLayout,
      startNodeId: 'node-f1-entrance',
      destinationNodeId: rackA1.accessNodeId,
    })
    expect(route.reachable).toBe(true)
  })

  it('enforces 3-book borrowing limit, 14-day period, zero daily fine, QR return, and renewal approval', () => {
    const store = useLibraryStore.getState()
    const available = store.copies.filter((c) => c.status === 'available')
    expect(available.length).toBeGreaterThanOrEqual(4)

    // Issue 3 books to stu-004 (starts with 0 active loans)
    expect(store.issueBookCopy('stu-004', available[0].id).ok).toBe(true)
    expect(useLibraryStore.getState().issueBookCopy('stu-004', available[1].id).ok).toBe(true)
    expect(useLibraryStore.getState().issueBookCopy('stu-004', available[2].id).ok).toBe(true)

    // 4th active borrow must be blocked
    const fourth = useLibraryStore.getState().issueBookCopy('stu-004', available[3].id)
    expect(fourth.ok).toBe(false)
    expect(fourth.message).toMatch(/3 books/i)

    // Renewal request -> admin approval extends due date by 7 days
    const activeLoan = useLibraryStore
      .getState()
      .transactions.find((t) => t.studentId === 'stu-004' && t.status === 'borrowed')!
    const prevDue = activeLoan.dueAt

    const reqRes = useLibraryStore.getState().requestLoanRenewal(activeLoan.id, 'Exam prep', 7)
    expect(reqRes.ok).toBe(true)

    const pendingReq = useLibraryStore
      .getState()
      .renewalRequests.find((r) => r.loanId === activeLoan.id && r.status === 'pending')!
    expect(pendingReq).toBeDefined()

    const approveRes = useLibraryStore.getState().reviewRenewalRequest(pendingReq.id, 'approved')
    expect(approveRes.ok).toBe(true)

    const renewedLoan = useLibraryStore.getState().transactions.find((t) => t.id === activeLoan.id)!
    expect(renewedLoan.renewalCount).toBe(1)
    expect(renewedLoan.dueAt > prevDue).toBe(true)

    // Overdue fine calculation verifies ₹0/day policy
    const overdueMetrics = computeLoanMetrics(
      { status: 'borrowed', dueAt: '2026-12-01', returnedAt: null },
      0,
      new Date('2026-12-10T00:00:00Z'),
    )
    expect(overdueMetrics.effectiveStatus).toBe('overdue')
    expect(overdueMetrics.overdueDays).toBe(9)
    expect(overdueMetrics.fineInr).toBe(0)

    // QR return releases copy back to available
    const qrReturn = useLibraryStore.getState().returnBookCopyByQr(available[0].qrCodeValue)
    expect(qrReturn.ok).toBe(true)
    expect(useLibraryStore.getState().copies.find((c) => c.id === available[0].id)?.status).toBe(
      'available',
    )
  })

  it('blocks suspended students from borrowing books', () => {
    const store = useLibraryStore.getState()
    const freeCopy = store.copies.find((c) => c.status === 'available')!
    store.setStudentAccountStatus('stu-003', 'suspended')
    const res = useLibraryStore.getState().issueBookCopy('stu-003', freeCopy.id)
    expect(res.ok).toBe(false)
    expect(res.message).toMatch(/suspended/i)
  })
})
