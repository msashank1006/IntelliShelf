import { useMemo, useState, type FormEvent } from 'react'
import { Plus, QrCode, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AdminSubNav } from '@/components/layout/AdminSubNav'
import { Badge, Button, Card, Input, Select } from '@/components/ui'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { CopyCondition, CopyStatus } from '@/types/library'

/**
 * Page 24 — Physical Copy inventory management separating copies from book titles.
 */
export function ManageCopiesPage() {
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const addBookCopy = useLibraryStore((state) => state.addBookCopy)
  const updateBookCopy = useLibraryStore((state) => state.updateBookCopy)
  const pushToast = useToastStore((state) => state.push)

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | CopyStatus>('all')
  const [newBookId, setNewBookId] = useState(books[0]?.id ?? '')
  const [newRackId, setNewRackId] = useState(layout.racks[0]?.id ?? '')
  const [newShelfNum, setNewShelfNum] = useState(1)
  const [newCondition, setNewCondition] = useState<CopyCondition>('Excellent')

  const filteredCopies = useMemo(() => {
    const q = query.trim().toLowerCase()
    return copies
      .filter((c) => (statusFilter === 'all' ? true : c.status === statusFilter))
      .filter((c) => {
        if (!q) return true
        const bk = books.find((b) => b.id === c.bookId)
        return (
          c.accessionNumber.toLowerCase().includes(q) ||
          (bk?.title.toLowerCase().includes(q) ?? false)
        )
      })
      .slice(0, 40)
  }, [copies, statusFilter, query, books])

  const handleAddCopy = (event: FormEvent) => {
    event.preventDefault()
    const rack = layout.racks.find((r) => r.id === newRackId) ?? layout.racks[0]
    const accessionNumber = `IS-${rack.code}-${Date.now().toString().slice(-4)}`
    const created = addBookCopy({
      bookId: newBookId,
      accessionNumber,
      floorId: rack.floorId,
      sectionId: rack.sectionId,
      rackId: rack.id,
      shelfNumber: newShelfNum,
      status: 'available',
      condition: newCondition,
    })
    pushToast({
      title: 'Physical copy added',
      description: `${created.accessionNumber} assigned to Rack ${rack.code}, Shelf ${newShelfNum}.`,
      tone: 'success',
    })
  }

  return (
    <div className="space-y-6">
      <AdminSubNav
        tabs={[
          { label: 'Book Titles', to: '/admin/books' },
          { label: 'Physical Copies', to: '/admin/copies' },
        ]}
      />
      <div>
        <Badge variant="teal">Copy-Level Tracking</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          Manage Physical Copies ({copies.length})
        </h1>
        <p className="text-sm text-[var(--is-text-muted)]">
          Status and shelf updates immediately synchronize availability across Explore Books, Book
          Details, and 3D Navigation.
        </p>
      </div>

      {/* Add Physical Copy */}
      <Card>
        <form onSubmit={handleAddCopy} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select
            label="Book Title"
            value={newBookId}
            onChange={(e) => setNewBookId(e.target.value)}
          >
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </Select>

          <Select
            label="Assigned Rack"
            value={newRackId}
            onChange={(e) => setNewRackId(e.target.value)}
          >
            {layout.racks.map((r) => (
              <option key={r.id} value={r.id}>
                Rack {r.code} ({r.floorId})
              </option>
            ))}
          </Select>

          <Select
            label="Shelf"
            value={newShelfNum}
            onChange={(e) => setNewShelfNum(Number(e.target.value))}
          >
            {[1, 2, 3, 4].map((num) => (
              <option key={num} value={num}>
                Shelf {num}
              </option>
            ))}
          </Select>

          <Select
            label="Condition"
            value={newCondition}
            onChange={(e) => setNewCondition(e.target.value as CopyCondition)}
          >
            <option value="Excellent">Excellent</option>
            <option value="Good">Good</option>
            <option value="Fair">Fair</option>
          </Select>

          <div className="flex items-end">
            <Button type="submit" variant="primary" className="w-full">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Copy</span>
            </Button>
          </div>
        </form>
      </Card>

      <Card className="grid gap-3 p-4 sm:grid-cols-2">
        <Input
          placeholder="Search accession number or book title..."
          icon={<Search className="h-4 w-4" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | CopyStatus)}
        >
          <option value="all">All Copy Statuses</option>
          <option value="available">Available</option>
          <option value="borrowed">Borrowed</option>
          <option value="reserved">Reserved</option>
          <option value="maintenance">Under Maintenance</option>
          <option value="missing">Missing</option>
        </Select>
      </Card>

      <div className="overflow-x-auto rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)]">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-[var(--is-border)] bg-[var(--is-surface-muted)] text-xs text-[var(--is-text-muted)] uppercase">
            <tr>
              <th className="px-4 py-3">Accession</th>
              <th className="px-4 py-3">Book Title</th>
              <th className="px-4 py-3">Rack</th>
              <th className="px-4 py-3">Shelf</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">QR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--is-border)]">
            {filteredCopies.map((copy) => {
              const bk = books.find((b) => b.id === copy.bookId)
              return (
                <tr key={copy.id} className="hover:bg-[var(--is-surface-muted)]/40">
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    {copy.accessionNumber}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-[var(--is-text)]">
                    {bk?.title ?? copy.bookId}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Rack for ${copy.accessionNumber}`}
                      value={copy.rackId ?? ''}
                      onChange={(e) => {
                        const rack = layout.racks.find((r) => r.id === e.target.value)
                        if (rack) {
                          updateBookCopy(copy.id, {
                            rackId: rack.id,
                            floorId: rack.floorId,
                            sectionId: rack.sectionId,
                          })
                        }
                      }}
                      className="rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] px-2 py-1 text-xs"
                    >
                      {layout.racks.map((r) => (
                        <option key={r.id} value={r.id}>
                          Rack {r.code}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Shelf for ${copy.accessionNumber}`}
                      value={copy.shelfNumber ?? 1}
                      onChange={(e) =>
                        updateBookCopy(copy.id, { shelfNumber: Number(e.target.value) })
                      }
                      className="rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] px-2 py-1 text-xs"
                    >
                      {[1, 2, 3, 4].map((num) => (
                        <option key={num} value={num}>
                          Shelf {num}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Status for ${copy.accessionNumber}`}
                      value={copy.status}
                      onChange={(e) =>
                        updateBookCopy(copy.id, { status: e.target.value as CopyStatus })
                      }
                      className="rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] px-2 py-1 text-xs"
                    >
                      <option value="available">available</option>
                      <option value="borrowed">borrowed</option>
                      <option value="reserved">reserved</option>
                      <option value="maintenance">maintenance</option>
                      <option value="missing">missing</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/admin/qr?copyId=${copy.id}`}>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Generate QR for ${copy.accessionNumber}`}
                      >
                        <QrCode className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                      </Button>
                    </Link>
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
