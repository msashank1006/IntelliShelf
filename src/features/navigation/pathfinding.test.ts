import { describe, expect, it } from 'vitest'
import { DEFAULT_LIBRARY_LAYOUT } from '@/data/libraryLayout'
import {
  findShortestRoute,
  segmentHitsObstacle,
  validateLibraryLayout,
} from '@/features/navigation/pathfinding'
import type { LibraryLayout } from '@/types/library'

describe('A* indoor pathfinding', () => {
  it('calculates valid obstacle-free routes from entrance to every rack in the single-floor library', () => {
    const obstacles = [
      ...DEFAULT_LIBRARY_LAYOUT.racks,
      ...DEFAULT_LIBRARY_LAYOUT.fixtures.filter(
        (f) =>
          f.kind === 'wall' || f.kind === 'table' || f.kind === 'reception' || f.kind === 'counter',
      ),
    ]
    const nodeMap = new Map(DEFAULT_LIBRARY_LAYOUT.nodes.map((n) => [n.id, n]))

    for (const rack of DEFAULT_LIBRARY_LAYOUT.racks) {
      const route = findShortestRoute({
        layout: DEFAULT_LIBRARY_LAYOUT,
        startNodeId: 'node-f1-entrance',
        destinationNodeId: rack.accessNodeId,
        destinationRackId: rack.id,
        destinationShelfNumber: 2,
      })

      expect(route.reachable).toBe(true)
      expect(route.nodeIds[0]).toBe('node-f1-entrance')
      expect(route.nodeIds[route.nodeIds.length - 1]).toBe(rack.accessNodeId)
      expect(route.totalDistanceMeters).toBeGreaterThan(5)

      for (let i = 0; i < route.nodeIds.length - 1; i++) {
        const a = nodeMap.get(route.nodeIds[i])!
        const b = nodeMap.get(route.nodeIds[i + 1])!
        expect(segmentHitsObstacle(a.x, a.z, b.x, b.z, obstacles)).toBe(false)
      }
    }
  })

  it('supports extensible multi-floor and accessible elevator routing when multiple floors exist', () => {
    const multiFloorLayout: LibraryLayout = {
      ...DEFAULT_LIBRARY_LAYOUT,
      floors: [
        ...DEFAULT_LIBRARY_LAYOUT.floors,
        {
          id: 'floor-2',
          level: 2,
          name: 'Second Floor',
          shortName: 'F2',
          width: 34,
          depth: 24,
          elevationY: 4.8,
        },
      ],
      nodes: [
        ...DEFAULT_LIBRARY_LAYOUT.nodes,
        {
          id: 'node-f1-stairs',
          floorId: 'floor-1',
          label: 'Stairs F1',
          kind: 'stairs',
          x: -7,
          z: -9,
          accessible: false,
        },
        {
          id: 'node-f2-stairs',
          floorId: 'floor-2',
          label: 'Stairs F2',
          kind: 'stairs',
          x: -7,
          z: -9,
          accessible: false,
        },
        {
          id: 'node-f1-elevator',
          floorId: 'floor-1',
          label: 'Elevator F1',
          kind: 'elevator',
          x: 7,
          z: -9,
          accessible: true,
        },
        {
          id: 'node-f2-elevator',
          floorId: 'floor-2',
          label: 'Elevator F2',
          kind: 'elevator',
          x: 7,
          z: -9,
          accessible: true,
        },
        {
          id: 'node-f2-goal',
          floorId: 'floor-2',
          label: 'Upper Goal',
          kind: 'rack-access',
          x: 3.5,
          z: -5.8,
          accessible: true,
        },
      ],
      edges: [
        ...DEFAULT_LIBRARY_LAYOUT.edges,
        { from: 'node-w-r1', to: 'node-f1-stairs', weight: 3.2, accessible: false },
        {
          from: 'node-f1-stairs',
          to: 'node-f2-stairs',
          weight: 6.5,
          isVertical: true,
          verticalKind: 'stairs',
          accessible: false,
        },
        { from: 'node-f2-stairs', to: 'node-f2-goal', weight: 11, accessible: false },
        { from: 'node-e-r1', to: 'node-f1-elevator', weight: 3.2, accessible: true },
        {
          from: 'node-f1-elevator',
          to: 'node-f2-elevator',
          weight: 8.5,
          isVertical: true,
          verticalKind: 'elevator',
          accessible: true,
        },
        { from: 'node-f2-elevator', to: 'node-f2-goal', weight: 4.7, accessible: true },
      ],
    }

    const accessibleRoute = findShortestRoute({
      layout: multiFloorLayout,
      startNodeId: 'node-f1-entrance',
      destinationNodeId: 'node-f2-goal',
      accessibleOnly: true,
    })

    expect(accessibleRoute.reachable).toBe(true)
    expect(accessibleRoute.nodeIds).toContain('node-f1-elevator')
    expect(accessibleRoute.nodeIds).not.toContain('node-f1-stairs')
  })

  it('detects unreachable destination when node does not exist', () => {
    const disconnectedLayout = {
      ...DEFAULT_LIBRARY_LAYOUT,
      edges: DEFAULT_LIBRARY_LAYOUT.edges.filter((e) => e.from !== 'node-a1' && e.to !== 'node-a1'),
      nodes: DEFAULT_LIBRARY_LAYOUT.nodes.filter((n) => n.id !== 'node-a1'),
    }

    const missingRoute = findShortestRoute({
      layout: disconnectedLayout,
      startNodeId: 'node-f1-entrance',
      destinationNodeId: 'node-a1',
    })

    expect(missingRoute.reachable).toBe(false)
    expect(missingRoute.errorReason).toBeTruthy()
  })

  it('validates default single-floor layout has zero rack overlaps and all racks are reachable', () => {
    const validation = validateLibraryLayout(DEFAULT_LIBRARY_LAYOUT)
    expect(validation.valid).toBe(true)
    expect(validation.overlappingRackPairs).toHaveLength(0)
    expect(validation.unreachableRackCodes).toHaveLength(0)
  })
})
