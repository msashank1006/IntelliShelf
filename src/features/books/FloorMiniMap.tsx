import type { LibraryLayout } from '@/types/library'

export interface FloorMiniMapProps {
  layout: LibraryLayout
  floorId: string
  highlightRackId?: string | null
  title?: string
}

/**
 * Compact 2D architectural floor preview highlighting a target rack inside the library.
 */
export function FloorMiniMap({ layout, floorId, highlightRackId, title }: FloorMiniMapProps) {
  const floor = layout.floors.find((f) => f.id === floorId) ?? layout.floors[0]
  const racks = layout.racks.filter((r) => r.floorId === floor.id)
  const fixtures = layout.fixtures.filter(
    (f) => f.floorId === floor.id && f.kind !== 'wall' && f.kind !== 'window',
  )
  const halfW = floor.width / 2
  const halfD = floor.depth / 2

  return (
    <div className="rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3">
      <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--is-text-secondary)]">
        <span>{title ?? floor.name}</span>
        <span className="text-[11px] text-[var(--is-text-muted)]">
          {floor.width}m × {floor.depth}m
        </span>
      </div>
      <svg
        viewBox={`${-halfW - 0.5} ${-halfD - 0.5} ${floor.width + 1} ${floor.depth + 1}`}
        className="h-40 w-full rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)]"
        role="img"
        aria-label={`Floor layout preview for ${floor.name}`}
      >
        <rect
          x={-halfW}
          y={-halfD}
          width={floor.width}
          height={floor.depth}
          fill="none"
          stroke="currentColor"
          strokeWidth="0.2"
          className="text-slate-300 dark:text-slate-700"
        />
        {fixtures.map((fixture) => (
          <rect
            key={fixture.id}
            x={fixture.x - fixture.width / 2}
            y={fixture.z - fixture.depth / 2}
            width={fixture.width}
            height={fixture.depth}
            rx="0.2"
            className="fill-slate-200 dark:fill-slate-800"
          />
        ))}
        {racks.map((rack) => {
          const isTarget = rack.id === highlightRackId
          return (
            <g key={rack.id}>
              <rect
                x={rack.x - rack.width / 2}
                y={rack.z - rack.depth / 2}
                width={rack.width}
                height={rack.depth}
                rx="0.25"
                fill={isTarget ? '#0D9488' : '#64748B'}
                opacity={isTarget ? 1 : 0.45}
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
    </div>
  )
}
