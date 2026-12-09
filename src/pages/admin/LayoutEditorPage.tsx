import { lazy, Suspense, useMemo, useState, type ChangeEvent } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Move,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react'
import { z } from 'zod'
import { AdminSubNav } from '@/components/layout/AdminSubNav'
import { Badge, Button, Card, ErrorBoundary, Input, Skeleton } from '@/components/ui'
import { findShortestRoute, validateLibraryLayout } from '@/features/navigation/pathfinding'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type {
  FixtureKind,
  LibraryFixture,
  LibraryLayout,
  NavigationNode,
  Rack,
  SubjectCategory,
} from '@/types/library'

const LazyHero3DPreview = lazy(() =>
  import('@/features/library-3d/Hero3DPreview').then((m) => ({ default: m.Hero3DPreview })),
)

const layoutImportSchema = z.object({
  version: z.number(),
  name: z.string().min(1),
  floors: z.array(z.any()).min(1),
  sections: z.array(z.any()),
  racks: z.array(z.any()),
  fixtures: z.array(z.any()),
  nodes: z.array(z.any()),
  edges: z.array(z.any()),
})

function snapToHalf(val: number): number {
  return Math.round(val * 2) / 2
}

/**
 * Page 27 — Interactive 2D/3D Library Layout Editor synchronizing directly with A* navigation.
 */
export function LayoutEditorPage() {
  const storeLayout = useLibraryStore((state) => state.layout)
  const updateLayout = useLibraryStore((state) => state.updateLayout)
  const resetLayout = useLibraryStore((state) => state.resetLayout)
  const pushToast = useToastStore((state) => state.push)

  const [draft, setDraft] = useState<LibraryLayout>(storeLayout)
  const [undoStack, setUndoStack] = useState<LibraryLayout[]>([])
  const [redoStack, setRedoStack] = useState<LibraryLayout[]>([])
  const [activeFloorId, setActiveFloorId] = useState(storeLayout.floors[0]?.id ?? 'floor-1')
  const [selectedRackId, setSelectedRackId] = useState<string>(storeLayout.racks[0]?.id ?? '')
  const [gridSnap, setGridSnap] = useState(true)
  const [newFixtureKind, setNewFixtureKind] = useState<FixtureKind>('table')

  const pushDraft = (next: LibraryLayout) => {
    setUndoStack((u) => [...u.slice(-14), draft])
    setRedoStack([])
    setDraft(next)
  }

  const handleUndo = () => {
    if (undoStack.length === 0) return
    const prev = undoStack[undoStack.length - 1]
    setUndoStack((u) => u.slice(0, -1))
    setRedoStack((r) => [...r, draft])
    setDraft(prev)
  }

  const handleRedo = () => {
    if (redoStack.length === 0) return
    const next = redoStack[redoStack.length - 1]
    setRedoStack((r) => r.slice(0, -1))
    setUndoStack((u) => [...u, draft])
    setDraft(next)
  }

  const floorRacks = useMemo(
    () => draft.racks.filter((r) => r.floorId === activeFloorId),
    [draft.racks, activeFloorId],
  )
  const floorFixtures = useMemo(
    () => draft.fixtures.filter((f) => f.floorId === activeFloorId),
    [draft.fixtures, activeFloorId],
  )
  const selectedRack = draft.racks.find((r) => r.id === selectedRackId) ?? floorRacks[0] ?? null

  const validation = useMemo(() => validateLibraryLayout(draft), [draft])
  const sampleRoute = useMemo(
    () =>
      findShortestRoute({
        layout: draft,
        startNodeId: 'node-f1-entrance',
        destinationNodeId: selectedRack?.accessNodeId ?? '',
      }),
    [draft, selectedRack],
  )

  const handleAddRack = () => {
    const num = draft.racks.length + 1
    const code = `R${num}`
    const rackId = `rack-custom-${Date.now().toString().slice(-4)}`
    const accessNodeId = `node-${activeFloorId}-${code.toLowerCase()}`
    const x = 8.5
    const z = -8.5

    const newNode: NavigationNode = {
      id: accessNodeId,
      floorId: activeFloorId,
      label: `Rack ${code} Aisle`,
      kind: 'rack-access',
      x,
      z: z + 1.7,
      isCheckpoint: true,
      accessible: true,
    }

    const newRack: Rack = {
      id: rackId,
      code,
      floorId: activeFloorId,
      sectionId: draft.sections.find((s) => s.floorId === activeFloorId)?.id ?? 'sec-f1-core',
      label: `Rack ${code} · Custom Collection`,
      subject: 'Programming' as SubjectCategory,
      x,
      z,
      width: 3.6,
      depth: 1.0,
      rotationY: 0,
      shelfCount: 4,
      shelves: [1, 2, 3, 4].map((n) => ({
        shelfNumber: n,
        label: `Shelf ${n}`,
        capacity: 16,
        subjectTag: 'Programming',
      })),
      accessNodeId,
    }

    pushDraft({
      ...draft,
      racks: [...draft.racks, newRack],
      nodes: [...draft.nodes, newNode],
    })
    setSelectedRackId(rackId)
  }

  const handleAddFixture = () => {
    const id = `fix-${Date.now().toString().slice(-5)}`
    const dims: Record<FixtureKind, { w: number; d: number; h: number }> = {
      wall: { w: 4, d: 0.35, h: 3.2 },
      door: { w: 1.6, d: 0.35, h: 2.4 },
      window: { w: 3, d: 0.3, h: 2.2 },
      reception: { w: 3.2, d: 1.2, h: 1.1 },
      counter: { w: 3.2, d: 1.2, h: 1.1 },
      table: { w: 2.6, d: 1.3, h: 0.78 },
      chair: { w: 0.6, d: 0.6, h: 0.85 },
      stairs: { w: 3.0, d: 2.8, h: 2.8 },
      elevator: { w: 2.4, d: 2.4, h: 3.2 },
      entrance: { w: 3.6, d: 0.6, h: 2.5 },
      'study-zone': { w: 4.0, d: 3.0, h: 0.2 },
    }
    const dim = dims[newFixtureKind]
    const fixture: LibraryFixture = {
      id,
      floorId: activeFloorId,
      kind: newFixtureKind,
      label: `Added ${newFixtureKind}`,
      x: 5.5,
      z: 4.5,
      width: dim.w,
      depth: dim.d,
      height: dim.h,
    }
    pushDraft({ ...draft, fixtures: [...draft.fixtures, fixture] })
    pushToast({
      title: `Added ${newFixtureKind}`,
      description: `Placed on ${activeFloorId}`,
      tone: 'info',
    })
  }

  const handleAddCheckpoint = () => {
    const cpId = `node-cp-${Date.now().toString().slice(-4)}`
    const node: NavigationNode = {
      id: cpId,
      floorId: activeFloorId,
      label: `Checkpoint ${draft.nodes.filter((n) => n.isCheckpoint).length + 1}`,
      kind: 'checkpoint',
      x: 7.0,
      z: 0.2,
      isCheckpoint: true,
      accessible: true,
    }
    pushDraft({ ...draft, nodes: [...draft.nodes, node] })
    pushToast({ title: 'Checkpoint added', description: node.label, tone: 'success' })
  }

  const updateSelectedRack = (patch: Partial<Rack>) => {
    if (!selectedRack) return
    const nextX =
      patch.x !== undefined && gridSnap ? snapToHalf(patch.x) : (patch.x ?? selectedRack.x)
    const nextZ =
      patch.z !== undefined && gridSnap ? snapToHalf(patch.z) : (patch.z ?? selectedRack.z)

    pushDraft({
      ...draft,
      racks: draft.racks.map((r) =>
        r.id === selectedRack.id ? { ...r, ...patch, x: nextX, z: nextZ } : r,
      ),
      nodes: draft.nodes.map((n) =>
        n.id === selectedRack.accessNodeId
          ? { ...n, x: nextX, z: Number((nextZ + 1.7).toFixed(2)) }
          : n,
      ),
    })
  }

  const handleDeleteSelectedRack = () => {
    if (!selectedRack) return
    pushDraft({
      ...draft,
      racks: draft.racks.filter((r) => r.id !== selectedRack.id),
      nodes: draft.nodes.filter((n) => n.id !== selectedRack.accessNodeId),
    })
    setSelectedRackId('')
  }

  const handleSaveLayout = () => {
    if (validation.overlappingRackPairs.length > 0) {
      pushToast({
        title: 'Layout validation blocked save',
        description: validation.warnings[0],
        tone: 'error',
      })
      return
    }
    updateLayout(draft)
    pushToast({
      title: 'Library layout saved',
      description: '3D Navigator and A* pathfinding graph now use this configuration.',
      tone: 'success',
    })
  }

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'intellishelf-layout.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportJson = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed: unknown = JSON.parse(text)
      const validated = layoutImportSchema.safeParse(parsed)
      if (!validated.success) {
        pushToast({
          title: 'Invalid layout JSON',
          description: 'Uploaded file does not match the IntelliShelf layout schema.',
          tone: 'error',
        })
        return
      }
      pushDraft(parsed as LibraryLayout)
      pushToast({
        title: 'Layout JSON imported',
        description: 'Review validation status and click Save Layout to apply.',
        tone: 'success',
      })
    } catch {
      pushToast({
        title: 'JSON parse error',
        description: 'Could not read layout file.',
        tone: 'error',
      })
    }
    event.target.value = ''
  }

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
          <Badge variant="teal">Unified 2D / 3D Configuration</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            3D Library Layout Editor
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Changes saved here update the live 3D environment and A* pathfinding graph used by
            student navigation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Undo</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Redo</span>
          </Button>
          <Button size="sm" variant="outline" onClick={handleExportJson}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </Button>
          <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--is-border-strong)] bg-[var(--is-surface)] px-3 text-xs font-medium hover:bg-[var(--is-surface-muted)]">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import JSON</span>
            <input
              type="file"
              accept="application/json"
              onChange={handleImportJson}
              className="sr-only"
            />
          </label>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              resetLayout()
              setDraft(useLibraryStore.getState().layout)
              pushToast({ title: 'Layout reset to default', tone: 'info' })
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </Button>
          <Button size="sm" variant="primary" onClick={handleSaveLayout}>
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save Layout</span>
          </Button>
        </div>
      </div>

      {/* Validation Status Banner */}
      <Card
        className={`flex flex-wrap items-center justify-between gap-3 p-4 ${
          validation.valid
            ? 'border-brand-success/35 bg-brand-success/5'
            : 'border-brand-warning/45 bg-brand-warning/10'
        }`}
      >
        <div className="flex items-center gap-2.5 text-sm">
          {validation.valid ? (
            <CheckCircle2 className="h-4 w-4 text-brand-success" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-brand-warning" aria-hidden="true" />
          )}
          <span className="font-medium text-[var(--is-text)]">
            {validation.valid
              ? `Layout valid · All ${draft.racks.length} racks clear and reachable`
              : validation.warnings[0]}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-[var(--is-text-muted)]">
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={gridSnap}
              onChange={(e) => setGridSnap(e.target.checked)}
            />
            <span>0.5m Grid Snap</span>
          </label>
          <span>Floor: {activeFloorId}</span>
        </div>
      </Card>

      {/* Floor Toolbar + Add Tools */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {draft.floors.length > 1 ? (
            draft.floors.map((f) => (
              <Button
                key={f.id}
                size="sm"
                variant={activeFloorId === f.id ? 'primary' : 'outline'}
                onClick={() => setActiveFloorId(f.id)}
              >
                {f.shortName}
              </Button>
            ))
          ) : (
            <Badge variant="neutral">
              {draft.floors[0]?.name ?? 'Main Hall'} · {draft.floors[0]?.width ?? 34}m ×{' '}
              {draft.floors[0]?.depth ?? 24}m
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={handleAddRack}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Rack</span>
          </Button>
          <Button size="sm" variant="outline" onClick={handleAddCheckpoint}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Checkpoint</span>
          </Button>
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Fixture type"
              value={newFixtureKind}
              onChange={(e) => setNewFixtureKind(e.target.value as FixtureKind)}
              className="h-8 rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] px-2 text-xs"
            >
              <option value="table">Table</option>
              <option value="wall">Wall</option>
              <option value="door">Door</option>
              <option value="stairs">Stairs</option>
              <option value="elevator">Elevator</option>
              <option value="entrance">Entrance</option>
            </select>
            <Button size="sm" variant="outline" onClick={handleAddFixture}>
              Add Fixture
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* 2D Editing Canvas */}
        <Card className="space-y-3 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[var(--is-text)]">
              2D Interactive Floor Canvas (Click rack to select)
            </h2>
            <span className="text-xs text-[var(--is-text-muted)]">
              {draft.floors[0]?.width ?? 34}m × {draft.floors[0]?.depth ?? 24}m
            </span>
          </div>

          <svg
            viewBox={`${-(draft.floors[0]?.width ?? 34) / 2 - 0.5} ${-(draft.floors[0]?.depth ?? 24) / 2 - 0.5} ${(draft.floors[0]?.width ?? 34) + 1} ${(draft.floors[0]?.depth ?? 24) + 1}`}
            className="h-80 w-full rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)]"
          >
            {/* Grid */}
            <rect
              x={-(draft.floors[0]?.width ?? 34) / 2}
              y={-(draft.floors[0]?.depth ?? 24) / 2}
              width={draft.floors[0]?.width ?? 34}
              height={draft.floors[0]?.depth ?? 24}
              className="fill-[var(--is-surface)] stroke-slate-300 dark:stroke-slate-700"
              strokeWidth="0.15"
            />
            {floorFixtures.map((fix) => (
              <rect
                key={fix.id}
                x={fix.x - fix.width / 2}
                y={fix.z - fix.depth / 2}
                width={fix.width}
                height={fix.depth}
                rx="0.2"
                className="fill-slate-300 dark:fill-slate-700"
              />
            ))}
            {floorRacks.map((rack) => {
              const selected = rack.id === selectedRack?.id
              return (
                <g
                  key={rack.id}
                  onClick={() => setSelectedRackId(rack.id)}
                  className="cursor-pointer"
                >
                  <rect
                    x={rack.x - rack.width / 2}
                    y={rack.z - rack.depth / 2}
                    width={rack.width}
                    height={rack.depth}
                    rx="0.25"
                    transform={`rotate(${rack.rotationY} ${rack.x} ${rack.z})`}
                    fill={selected ? '#2563EB' : '#0D9488'}
                  />
                  <text
                    x={rack.x}
                    y={rack.z + 0.25}
                    textAnchor="middle"
                    fontSize="0.85"
                    fontWeight="700"
                    fill="#FFFFFF"
                  >
                    {rack.code}
                  </text>
                </g>
              )
            })}
          </svg>

          {/* Selected Rack Inspector */}
          {selectedRack ? (
            <div className="space-y-3 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[var(--is-text)]">
                  Selected: Rack {selectedRack.code}
                </h3>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateSelectedRack({ rotationY: (selectedRack.rotationY + 90) % 360 })
                    }
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Rotate 90°</span>
                  </Button>
                  <Button size="sm" variant="ghost" onClick={handleDeleteSelectedRack}>
                    <Trash2 className="h-3.5 w-3.5 text-brand-error" aria-hidden="true" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Input
                  label="Code"
                  value={selectedRack.code}
                  onChange={(e) => updateSelectedRack({ code: e.target.value })}
                />
                <Input
                  label="X (m)"
                  type="number"
                  step={0.5}
                  value={selectedRack.x}
                  onChange={(e) => updateSelectedRack({ x: Number(e.target.value) })}
                />
                <Input
                  label="Z (m)"
                  type="number"
                  step={0.5}
                  value={selectedRack.z}
                  onChange={(e) => updateSelectedRack({ z: Number(e.target.value) })}
                />
                <Input
                  label="Shelves"
                  type="number"
                  min={2}
                  max={8}
                  value={selectedRack.shelfCount}
                  onChange={(e) => updateSelectedRack({ shelfCount: Number(e.target.value) })}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 text-xs text-[var(--is-text-muted)]">
                  <Move className="h-3 w-3" aria-hidden="true" />
                  Quick Move:
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateSelectedRack({ x: selectedRack.x - 0.5 })}
                >
                  West
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateSelectedRack({ x: selectedRack.x + 0.5 })}
                >
                  East
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateSelectedRack({ z: selectedRack.z - 0.5 })}
                >
                  North
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateSelectedRack({ z: selectedRack.z + 0.5 })}
                >
                  South
                </Button>
              </div>
            </div>
          ) : null}
        </Card>

        {/* Live 3D Preview */}
        <Card className="space-y-3 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[var(--is-text)]">
              Live 3D Layout Preview
            </h2>
            <Badge variant={sampleRoute.reachable ? 'success' : 'warning'}>
              {sampleRoute.reachable
                ? `Sample A* route: ${sampleRoute.totalDistanceMeters}m`
                : 'Target unreachable'}
            </Badge>
          </div>
          <div className="h-96 w-full overflow-hidden rounded-xl border border-[var(--is-border)] bg-slate-950/5 dark:bg-slate-950">
            <ErrorBoundary fallbackTitle="3D preview fallback">
              <Suspense fallback={<Skeleton className="h-full w-full" />}>
                <LazyHero3DPreview
                  layout={draft}
                  floorId={activeFloorId}
                  highlightRackId={selectedRack?.id ?? ''}
                />
              </Suspense>
            </ErrorBoundary>
          </div>
        </Card>
      </div>
    </div>
  )
}
