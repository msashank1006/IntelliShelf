import type { LibraryLayout, NavigationRoute } from '@/types/library'

export interface Floor2DFallbackProps {
  layout: LibraryLayout
  floorId: string
  route: NavigationRoute
  highlightRackId: string | null
}

/**
 * Accessible 2D indoor map fallback displaying floor geometry, racks, and the A* route.
 */
export function Floor2DFallback({ layout, floorId, route, highlightRackId }: Floor2DFallbackProps) {
  const floor = layout.floors.find((f) => f.id === floorId) ?? layout.floors[0]
  const racks = layout.racks.filter((r) => r.floorId === floor.id)
  const fixtures = layout.fixtures.filter(
    (f) => f.floorId === floor.id && f.kind !== 'wall' && f.kind !== 'window',
  )
  const floorNodes = route.nodeIds
    .map((id) => layout.nodes.find((n) => n.id === id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n))
    .filter((n) => n.floorId === floor.id)

  const pathD =
    floorNodes.length >= 2
      ? floorNodes.map((n, idx) => `${idx === 0 ? 'M' : 'L'} ${n.x} ${n.z}`).join(' ')
      : ''

  const startNode = layout.nodes.find((n) => n.id === route.startNodeId && n.floorId === floor.id)
  const halfW = floor.width / 2
  const halfD = floor.depth / 2

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-4">
      <div className="mb-2 flex items-center justify-between text-xs text-[var(--is-text-muted)]">
        <span className="font-semibold text-[var(--is-text)]">
          2D Architectural View · {floor.name}
        </span>
        <span>WebGL-free fallback active</span>
      </div>

      <svg
        viewBox={`${-halfW - 0.5} ${-halfD - 0.5} ${floor.width + 1} ${floor.depth + 1}`}
        className="h-full max-h-[420px] w-full rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)]"
        role="img"
        aria-label={`2D indoor navigation map for ${floor.name}`}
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
            rx="0.25"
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
                fill={isTarget ? '#0D9488' : '#78350F'}
                opacity={isTarget ? 1 : 0.78}
              />
              <text
                x={rack.x}
                y={rack.z + 0.28}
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

        {pathD ? (
          <path
            d={pathD}
            fill="none"
            stroke="#2563EB"
            strokeWidth="0.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {startNode ? (
          <circle
            cx={startNode.x}
            cy={startNode.z}
            r="0.58"
            fill="#2563EB"
            stroke="#FFFFFF"
            strokeWidth="0.18"
          />
        ) : null}
      </svg>
    </div>
  )
}
