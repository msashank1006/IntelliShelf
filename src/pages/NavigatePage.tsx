import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  Accessibility,
  Compass,
  Eye,
  Footprints,
  LocateFixed,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  QrCode,
  RefreshCw,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Container, PageHeader } from '@/components/layout'
import { Badge, BookCover, Button, Card, ErrorBoundary, Select, Skeleton } from '@/components/ui'
import { getBookAvailability } from '@/features/books/catalogUtils'
import { Floor2DFallback } from '@/features/library-3d/Floor2DFallback'
import type { NavigationViewMode } from '@/features/library-3d/Library3DScene'
import { findShortestRoute } from '@/features/navigation/pathfinding'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import { cn } from '@/utils/cn'

const LazyLibrary3DScene = lazy(() =>
  import('@/features/library-3d/Library3DScene').then((m) => ({ default: m.Library3DScene })),
)

function hasWebGL(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/**
 * Page 4 — Flagship Interactive 3D Indoor Library Navigation powered by Three.js and A* pathfinding.
 */
export function NavigatePage() {
  const [searchParams] = useSearchParams()
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const settings = useLibraryStore((state) => state.settings)
  const currentStartNodeId = useLibraryStore((state) => state.currentStartNodeId)
  const selectedNavigationBookId = useLibraryStore((state) => state.selectedNavigationBookId)
  const selectedNavigationCopyId = useLibraryStore((state) => state.selectedNavigationCopyId)
  const setStartNodeId = useLibraryStore((state) => state.setStartNodeId)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const incrementNavigationRoutesCount = useLibraryStore(
    (state) => state.incrementNavigationRoutesCount,
  )
  const pushToast = useToastStore((state) => state.push)

  const urlBookId = searchParams.get('bookId')
  const urlCopyId = searchParams.get('copyId')
  const urlRackId = searchParams.get('rackId')

  useEffect(() => {
    if (urlBookId) {
      setNavigationTarget(urlBookId, urlCopyId)
      return
    }
    if (urlRackId) {
      const rackCopy = copies.find((c) => c.rackId === urlRackId)
      if (rackCopy) {
        setNavigationTarget(rackCopy.bookId, rackCopy.id)
      }
    }
  }, [urlBookId, urlCopyId, urlRackId, copies, setNavigationTarget])

  const selectedBook =
    books.find((b) => b.id === (urlBookId || selectedNavigationBookId)) ?? books[0]
  const selectedBookId = selectedBook.id
  const bookCopies = useMemo(
    () => copies.filter((c) => c.bookId === selectedBookId),
    [copies, selectedBookId],
  )
  const selectedCopy =
    bookCopies.find((c) => c.id === (urlCopyId || selectedNavigationCopyId)) ??
    bookCopies.find((c) => c.status === 'available') ??
    bookCopies[0] ??
    null

  const destinationRack = selectedCopy?.rackId
    ? (layout.racks.find((r) => r.id === selectedCopy.rackId) ?? null)
    : null

  const [activeFloorId, setActiveFloorId] = useState<string>(
    () => destinationRack?.floorId ?? 'floor-1',
  )
  const [mode, setMode] = useState<NavigationViewMode>('overview')
  const [accessibleOnly, setAccessibleOnly] = useState(settings.accessibleRouteDefault)
  const [showAllFloors, setShowAllFloors] = useState(false)
  const [use2DFallback, setUse2DFallback] = useState(() => !hasWebGL())
  const [walkthroughPlaying, setWalkthroughPlaying] = useState(false)
  const [walkthroughProgress, setWalkthroughProgress] = useState(0)
  const [walkthroughSpeed, setWalkthroughSpeed] = useState(1)
  const [zoomCommand, setZoomCommand] = useState<{ id: number; delta: number } | null>(null)
  const [resetCommandId, setResetCommandId] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const viewportContainerRef = useRef<HTMLDivElement | null>(null)

  const startingNodes = useMemo(
    () => layout.nodes.filter((node) => node.isCheckpoint || node.kind !== 'corridor'),
    [layout.nodes],
  )

  const route = useMemo(
    () =>
      findShortestRoute({
        layout,
        startNodeId: currentStartNodeId,
        destinationNodeId: destinationRack?.accessNodeId ?? '',
        accessibleOnly,
        destinationRackId: destinationRack?.id,
        destinationShelfNumber: selectedCopy?.shelfNumber ?? undefined,
      }),
    [layout, currentStartNodeId, destinationRack, accessibleOnly, selectedCopy?.shelfNumber],
  )

  const availability = selectedBook ? getBookAvailability(selectedBook.id, copies, layout) : null
  const startNode = layout.nodes.find((n) => n.id === currentStartNodeId)
  const destFloor = destinationRack
    ? layout.floors.find((f) => f.id === destinationRack.floorId)
    : null
  const destSection = destinationRack
    ? layout.sections.find((s) => s.id === destinationRack.sectionId)
    : null

  const handleStartNavigation = () => {
    if (!route.reachable) {
      pushToast({
        title: 'Route unavailable',
        description: route.errorReason ?? 'Destination rack cannot be reached.',
        tone: 'error',
      })
      return
    }
    incrementNavigationRoutesCount()
    if (destinationRack) {
      setActiveFloorId(destinationRack.floorId)
    }
    setWalkthroughProgress(0)
    setMode('overview')
    pushToast({
      title: 'A* Route Calculated',
      description: `${route.totalDistanceMeters}m · ~${route.estimatedSeconds}s walking time`,
      tone: 'success',
    })
  }

  const handleStartWalkthrough = () => {
    setMode('walkthrough')
    setWalkthroughProgress(0)
    setWalkthroughPlaying(true)
  }

  const handleLocateShelf = () => {
    if (destinationRack) {
      setActiveFloorId(destinationRack.floorId)
    }
    setWalkthroughPlaying(false)
    setMode('shelf-locator')
  }

  const toggleFullscreen = async () => {
    const el = viewportContainerRef.current
    if (!el) return
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen()
        setIsFullscreen(true)
      } else {
        await document.exitFullscreen()
        setIsFullscreen(false)
      }
    } catch {
      setIsFullscreen((prev) => !prev)
    }
  }

  return (
    <Container size="xl" className="space-y-6">
      <PageHeader
        badge="Flagship · 3D Indoor Wayfinding"
        badgeVariant="teal"
        title="3D Library Navigation"
        description="Dynamic A* indoor routing across floors, aisles, stairs, and accessible elevators. Select your starting checkpoint or scan a location QR code."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/student/scan?returnTo=/navigate">
              <Button variant="outline" size="sm">
                <QrCode className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                <span>Scan Location QR</span>
              </Button>
            </Link>
            <Button variant="primary" size="sm" onClick={handleStartNavigation}>
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Start Navigation</span>
            </Button>
          </div>
        }
      />

      {/* Top Configuration Controls */}
      <Card className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label="Destination Book"
          value={selectedBook?.id ?? ''}
          onChange={(e) => {
            const nextBookId = e.target.value
            setNavigationTarget(nextBookId)
            const nextCopy = copies.find((c) => c.bookId === nextBookId && c.rackId)
            if (nextCopy) setActiveFloorId(nextCopy.floorId)
            setWalkthroughPlaying(false)
          }}
        >
          {books.map((book) => (
            <option key={book.id} value={book.id}>
              {book.title}
            </option>
          ))}
        </Select>

        <Select
          label="Physical Copy"
          value={selectedCopy?.id ?? ''}
          onChange={(e) => {
            const nextCopyId = e.target.value
            setNavigationTarget(selectedBook.id, nextCopyId)
            const copyObj = copies.find((c) => c.id === nextCopyId)
            if (copyObj) setActiveFloorId(copyObj.floorId)
          }}
        >
          {bookCopies.map((copy) => {
            const rack = layout.racks.find((r) => r.id === copy.rackId)
            return (
              <option key={copy.id} value={copy.id}>
                {copy.accessionNumber} ({copy.status}) — {rack ? `Rack ${rack.code}` : 'Unassigned'}
              </option>
            )
          })}
        </Select>

        <Select
          label="Starting Location (Selected / QR)"
          value={currentStartNodeId}
          onChange={(e) => {
            setStartNodeId(e.target.value)
            const node = layout.nodes.find((n) => n.id === e.target.value)
            if (node) setActiveFloorId(node.floorId)
            setWalkthroughPlaying(false)
          }}
        >
          {startingNodes.map((node) => {
            const f = layout.floors.find((fl) => fl.id === node.floorId)
            return (
              <option key={node.id} value={node.id}>
                {f?.shortName ?? node.floorId} · {node.label}
              </option>
            )
          })}
        </Select>

        <div className="flex flex-col justify-end gap-2">
          <button
            type="button"
            onClick={() => setAccessibleOnly((prev) => !prev)}
            aria-pressed={accessibleOnly}
            className={cn(
              'flex h-10 cursor-pointer items-center justify-between rounded-lg border px-3 text-sm font-medium transition-colors',
              accessibleOnly
                ? 'border-brand-teal bg-brand-teal/10 text-brand-teal dark:text-teal-300'
                : 'border-[var(--is-border)] bg-[var(--is-surface)] text-[var(--is-text-secondary)]',
            )}
          >
            <span className="flex items-center gap-2">
              <Accessibility className="h-4 w-4" aria-hidden="true" />
              <span>Accessible Elevator Route</span>
            </span>
            <span className="text-xs font-bold">{accessibleOnly ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </Card>

      {/* Main Split: 3D Map Viewport + Floating/Side Book & Turn-by-Turn Panel */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div
          ref={viewportContainerRef}
          className="flex flex-col overflow-hidden rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)] shadow-[var(--is-shadow-md)] lg:col-span-8"
        >
          {/* Mode & Floor Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--is-border)] bg-[var(--is-surface-muted)] px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                size="sm"
                variant={mode === 'overview' ? 'primary' : 'outline'}
                onClick={() => {
                  setWalkthroughPlaying(false)
                  setMode('overview')
                }}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Overview</span>
              </Button>
              <Button
                size="sm"
                variant={mode === 'walkthrough' ? 'primary' : 'outline'}
                onClick={handleStartWalkthrough}
              >
                <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Walkthrough</span>
              </Button>
              <Button
                size="sm"
                variant={mode === 'shelf-locator' ? 'secondary' : 'outline'}
                onClick={handleLocateShelf}
              >
                <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Shelf Locator</span>
              </Button>
            </div>

            {layout.floors.length > 1 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {layout.floors.map((floor) => (
                  <button
                    key={floor.id}
                    type="button"
                    onClick={() => {
                      setActiveFloorId(floor.id)
                      setShowAllFloors(false)
                    }}
                    className={cn(
                      'cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                      !showAllFloors && activeFloorId === floor.id
                        ? 'bg-brand-navy text-white dark:bg-brand-cyan dark:text-brand-navy'
                        : 'border border-[var(--is-border)] bg-[var(--is-surface)] text-[var(--is-text-secondary)]',
                    )}
                  >
                    F{floor.level}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowAllFloors((prev) => !prev)}
                  className={cn(
                    'cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold',
                    showAllFloors
                      ? 'bg-brand-blue text-white'
                      : 'border border-[var(--is-border)] bg-[var(--is-surface)] text-[var(--is-text-secondary)]',
                  )}
                >
                  All Floors
                </button>
              </div>
            ) : (
              <Badge variant="neutral">Single-Floor Main Hall · 34m × 24m</Badge>
            )}
          </div>

          {/* 3D Canvas / 2D Fallback Viewport */}
          <div className="relative h-[420px] w-full bg-slate-100 dark:bg-slate-950 sm:h-[500px]">
            {!use2DFallback ? (
              <ErrorBoundary fallbackTitle="3D Canvas unavailable — switched to 2D view">
                <Suspense fallback={<Skeleton className="h-full w-full rounded-none" />}>
                  <LazyLibrary3DScene
                    layout={layout}
                    activeFloorId={activeFloorId}
                    route={route}
                    mode={mode}
                    highlightRackId={destinationRack?.id ?? null}
                    highlightShelfNumber={selectedCopy?.shelfNumber ?? null}
                    walkthroughPlaying={walkthroughPlaying}
                    walkthroughProgress={walkthroughProgress}
                    walkthroughSpeed={walkthroughSpeed}
                    onWalkthroughProgress={setWalkthroughProgress}
                    onWalkthroughEnd={() => setWalkthroughPlaying(false)}
                    zoomCommand={zoomCommand}
                    resetCommandId={resetCommandId}
                    showAllFloors={showAllFloors}
                  />
                </Suspense>
              </ErrorBoundary>
            ) : (
              <Floor2DFallback
                layout={layout}
                floorId={activeFloorId}
                route={route}
                highlightRackId={destinationRack?.id ?? null}
              />
            )}

            {/* Floating Bottom Map Controls */}
            <div className="absolute right-3 bottom-3 left-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)]/95 p-1.5 shadow-md backdrop-blur-xs">
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Zoom in"
                  onClick={() => setZoomCommand((prev) => ({ id: (prev?.id ?? 0) + 1, delta: 1 }))}
                >
                  <ZoomIn className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Zoom out"
                  onClick={() => setZoomCommand((prev) => ({ id: (prev?.id ?? 0) + 1, delta: -1 }))}
                >
                  <ZoomOut className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Reset view"
                  onClick={() => {
                    setWalkthroughPlaying(false)
                    setMode('overview')
                    setResetCommandId((id) => id + 1)
                  }}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Recalculate route"
                  onClick={handleStartNavigation}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Toggle 2D / 3D map"
                  onClick={() => setUse2DFallback((prev) => !prev)}
                >
                  <span className="text-xs font-semibold">{use2DFallback ? '3D' : '2D'}</span>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Toggle fullscreen"
                  onClick={toggleFullscreen}
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </Button>
              </div>

              {mode === 'walkthrough' ? (
                <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)]/95 px-3 py-1.5 shadow-md backdrop-blur-xs">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => setWalkthroughPlaying((p) => !p)}
                  >
                    {walkthroughPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{walkthroughProgress >= 1 ? 'Replay' : 'Resume'}</span>
                      </>
                    )}
                  </Button>
                  <select
                    aria-label="Walkthrough speed"
                    value={walkthroughSpeed}
                    onChange={(e) => setWalkthroughSpeed(Number(e.target.value))}
                    className="rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] px-2 py-1 text-xs text-[var(--is-text)]"
                  >
                    <option value={0.5}>0.5x</option>
                    <option value={1}>1x</option>
                    <option value={2}>2x</option>
                  </select>
                  <span className="text-[11px] text-[var(--is-text-muted)]">
                    Simulated walkthrough · {Math.round(walkthroughProgress * 100)}%
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--is-border)] bg-[var(--is-surface)] px-4 py-2.5 text-xs text-[var(--is-text-muted)]">
            <span>
              Start marker represents selected or QR-confirmed checkpoint (indoor GPS is not used).
            </span>
            <span>Orbit: drag · Zoom: scroll · Pan: right-drag</span>
          </div>
        </div>

        {/* Right Floating-Style Book & Turn-by-Turn Information Panel */}
        <aside className="space-y-4 lg:col-span-4">
          {selectedBook ? (
            <Card className="space-y-4">
              <div className="flex gap-3.5">
                <BookCover
                  title={selectedBook.title}
                  author={selectedBook.author}
                  subject={selectedBook.subject}
                  coverUrl={selectedBook.coverUrl}
                  motif={selectedBook.coverMotif}
                  accent={selectedBook.coverAccent}
                  secondary={selectedBook.coverSecondary}
                  size="sm"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <Badge
                    variant={
                      availability && availability.availableCopies > 0 ? 'success' : 'warning'
                    }
                  >
                    {availability?.availableCopies ?? 0} available (Demo)
                  </Badge>
                  <h2 className="line-clamp-2 font-display text-base font-bold text-[var(--is-text)]">
                    {selectedBook.title}
                  </h2>
                  <p className="truncate text-xs text-[var(--is-text-muted)]">
                    {selectedBook.author}
                  </p>
                  <p className="font-mono text-[11px] text-[var(--is-text-secondary)]">
                    Copy: {selectedCopy?.accessionNumber ?? 'None'}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3 text-xs">
                <div>
                  <dt className="text-[var(--is-text-muted)]">Starting Location</dt>
                  <dd className="font-semibold text-[var(--is-text)]">
                    {startNode?.label ?? 'Main Entrance'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--is-text-muted)]">Destination Floor</dt>
                  <dd className="font-semibold text-[var(--is-text)]">
                    {destFloor?.shortName ?? 'Unassigned'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--is-text-muted)]">Section</dt>
                  <dd className="truncate font-semibold text-[var(--is-text)]">
                    {destSection?.name ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--is-text-muted)]">Rack & Shelf</dt>
                  <dd className="font-semibold text-brand-teal">
                    {destinationRack
                      ? `Rack ${destinationRack.code} · Shelf ${selectedCopy?.shelfNumber ?? 1}`
                      : 'Unassigned'}
                  </dd>
                </div>
              </dl>

              {route.reachable ? (
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[var(--is-border)] p-3">
                    <span className="text-[11px] text-[var(--is-text-muted)]">Total Distance</span>
                    <p className="font-display text-xl font-bold text-brand-blue dark:text-brand-cyan">
                      {route.totalDistanceMeters} m
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--is-border)] p-3">
                    <span className="text-[11px] text-[var(--is-text-muted)]">Walking Time</span>
                    <p className="font-display text-xl font-bold text-[var(--is-text)]">
                      ~{route.estimatedSeconds}s
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-brand-error/35 bg-brand-error/10 p-3 text-xs text-brand-error">
                  {route.errorReason}
                </div>
              )}
            </Card>
          ) : null}

          <Card className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-[var(--is-text)]">
              Turn-by-Turn Directions ({route.steps.length})
            </h3>
            {route.reachable ? (
              <ol className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {route.steps.map((step, index) => (
                  <li
                    key={`${step.nodeId}-${index}`}
                    className="flex items-start gap-2.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-2.5 text-xs"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-blue text-[10px] font-bold text-white">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[var(--is-text)]">{step.instruction}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--is-text-muted)]">
                        {step.floorName}
                        {step.distanceMeters > 0 ? ` · ${step.distanceMeters}m` : ''}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-xs text-[var(--is-text-muted)]">
                No walkable steps available for the current selection.
              </p>
            )}
          </Card>
        </aside>
      </div>
    </Container>
  )
}
