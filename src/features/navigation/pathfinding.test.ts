import { describe, expect, it } from 'vitest'
import { DEFAULT_LIBRARY_LAYOUT } from '@/data/libraryLayout'
import { findShortestRoute, validateLibraryLayout } from '@/features/navigation/pathfinding'

describe('A* indoor pathfinding', () => {
  it('calculates a valid multi-floor route from entrance to Rack C3', () => {
    const route = findShortestRoute({
      layout: DEFAULT_LIBRARY_LAYOUT,
      startNodeId: 'node-f1-entrance',
      destinationNodeId: 'node-f3-c3',
      accessibleOnly: false,
      destinationRackId: 'rack-c3',
      destinationShelfNumber: 2,
    })

    expect(route.reachable).toBe(true)
    expect(route.nodeIds[0]).toBe('node-f1-entrance')
    expect(route.nodeIds[route.nodeIds.length - 1]).toBe('node-f3-c3')
    expect(route.totalDistanceMeters).toBeGreaterThan(15)
    expect(route.steps.some((s) => s.isFloorTransition)).toBe(true)
  })

  it('routes via elevator instead of stairs when accessibleOnly is enabled', () => {
    const route = findShortestRoute({
      layout: DEFAULT_LIBRARY_LAYOUT,
      startNodeId: 'node-f1-entrance',
      destinationNodeId: 'node-f2-b1',
      accessibleOnly: true,
    })

    expect(route.reachable).toBe(true)
    expect(route.nodeIds).toContain('node-f1-elevator')
    expect(route.nodeIds).not.toContain('node-f1-stairs')
  })

  it('detects unreachable destination when node does not exist or is disconnected', () => {
    const disconnectedLayout = {
      ...DEFAULT_LIBRARY_LAYOUT,
      edges: DEFAULT_LIBRARY_LAYOUT.edges.filter(
        (e) => e.from !== 'node-f1-a1' && e.to !== 'node-f1-a1',
      ),
      nodes: DEFAULT_LIBRARY_LAYOUT.nodes.filter((n) => n.id !== 'node-f1-a1'),
    }

    const missingRoute = findShortestRoute({
      layout: disconnectedLayout,
      startNodeId: 'node-f1-entrance',
      destinationNodeId: 'node-f1-a1',
    })

    expect(missingRoute.reachable).toBe(false)
    expect(missingRoute.errorReason).toBeTruthy()
  })

  it('validates default layout has zero rack overlaps and all racks are reachable', () => {
    const validation = validateLibraryLayout(DEFAULT_LIBRARY_LAYOUT)
    expect(validation.valid).toBe(true)
    expect(validation.overlappingRackPairs).toHaveLength(0)
    expect(validation.unreachableRackCodes).toHaveLength(0)
  })
})
