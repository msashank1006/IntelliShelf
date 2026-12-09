import { useState } from 'react'
import { Compass, Layers, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AdminSubNav } from '@/components/layout/AdminSubNav'
import { Badge, Button, Card, Select } from '@/components/ui'
import { ALL_SUBJECTS } from '@/data/books'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { SubjectCategory } from '@/types/library'

/**
 * Page 26 — Manage library floors, sections, racks, shelves, and navigation checkpoints.
 */
export function ManageLocationsPage() {
  const layout = useLibraryStore((state) => state.layout)
  const copies = useLibraryStore((state) => state.copies)
  const updateRack = useLibraryStore((state) => state.updateRack)
  const pushToast = useToastStore((state) => state.push)

  const [floorFilter, setFloorFilter] = useState('All')

  const visibleRacks = layout.racks.filter((r) =>
    floorFilter === 'All' ? true : r.floorId === floorFilter,
  )
  const checkpoints = layout.nodes.filter((n) => n.isCheckpoint)

  return (
    <div className="space-y-6">
      <AdminSubNav
        tabs={[
          { label: '3D Layout Editor', to: '/admin/layout' },
          { label: 'Racks & Shelves', to: '/admin/locations' },
        ]}
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="teal">Spatial Inventory</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            Manage Racks & Shelves
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Configure rack subjects, shelf counts, and inspect racks directly inside the 3D indoor
            navigator.
          </p>
        </div>
        <Link to="/admin/layout">
          <Button variant="primary" size="sm">
            Open 3D Layout Editor
          </Button>
        </Link>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex flex-wrap gap-2">
          {layout.floors.map((f) => (
            <Badge key={f.id} variant="neutral">
              {f.shortName} · {layout.racks.filter((r) => r.floorId === f.id).length} racks
            </Badge>
          ))}
        </div>
        {layout.floors.length > 1 ? (
          <Select
            aria-label="Filter by floor"
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value)}
            className="w-56"
          >
            <option value="All">All Floors</option>
            {layout.floors.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Select>
        ) : null}
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleRacks.map((rack) => {
          const floor = layout.floors.find((f) => f.id === rack.floorId)
          const rackCopiesCount = copies.filter((c) => c.rackId === rack.id).length
          return (
            <Card key={rack.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Badge variant="blue">Rack {rack.code}</Badge>
                  <h2 className="mt-1.5 font-display text-base font-bold text-[var(--is-text)]">
                    {rack.label}
                  </h2>
                  <p className="text-xs text-[var(--is-text-muted)]">
                    {floor?.shortName} · ({rack.x}m, {rack.z}m) · {rackCopiesCount} copies
                  </p>
                </div>
                <Link to="/navigate">
                  <Button size="sm" variant="outline">
                    <Compass className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                    <span>3D</span>
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Select
                  label="Subject"
                  value={rack.subject}
                  onChange={(e) => {
                    updateRack(rack.id, { subject: e.target.value as SubjectCategory })
                    pushToast({
                      title: `Rack ${rack.code} updated`,
                      description: `Subject set to ${e.target.value}`,
                      tone: 'success',
                    })
                  }}
                >
                  {ALL_SUBJECTS.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Shelves"
                  value={rack.shelfCount}
                  onChange={(e) => updateRack(rack.id, { shelfCount: Number(e.target.value) })}
                >
                  {[3, 4, 5, 6].map((cnt) => (
                    <option key={cnt} value={cnt}>
                      {cnt} shelves
                    </option>
                  ))}
                </Select>
              </div>
            </Card>
          )
        })}
      </div>

      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-brand-teal" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[var(--is-text)]">
            Navigation Checkpoints ({checkpoints.length})
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {checkpoints.map((node) => (
            <span
              key={node.id}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] px-3 py-1.5 text-xs text-[var(--is-text)]"
            >
              <Layers className="h-3 w-3 text-brand-blue" aria-hidden="true" />
              <span>{node.label}</span>
            </span>
          ))}
        </div>
      </Card>
    </div>
  )
}
