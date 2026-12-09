import { beforeEach, describe, expect, it } from 'vitest'
import { getBookAvailability } from '@/features/books/catalogUtils'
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
})
