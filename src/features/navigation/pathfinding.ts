import type {
  LibraryFloor,
  LibraryLayout,
  NavigationEdge,
  NavigationNode,
  NavigationRoute,
  NavigationStep,
  Rack,
} from '@/types/library'

const WALKING_SPEED_MPS = 1.25

function heuristic(
  a: NavigationNode,
  b: NavigationNode,
  floorsMap: Map<string, LibraryFloor>,
): number {
  const floorA = floorsMap.get(a.floorId)?.level ?? 1
  const floorB = floorsMap.get(b.floorId)?.level ?? 1
  const horizontal = Math.hypot(a.x - b.x, a.z - b.z)
  const verticalPenalty = Math.abs(floorA - floorB) * 6.5
  return horizontal + verticalPenalty
}

/**
 * Checks whether two axis-aligned rack footprints overlap with clearance buffer.
 */
export function racksOverlap(a: Rack, b: Rack, buffer = 0.6): boolean {
  if (a.floorId !== b.floorId || a.id === b.id) {
    return false
  }
  const aHalfW = (a.rotationY % 180 === 0 ? a.width : a.depth) / 2 + buffer / 2
  const aHalfD = (a.rotationY % 180 === 0 ? a.depth : a.width) / 2 + buffer / 2
  const bHalfW = (b.rotationY % 180 === 0 ? b.width : b.depth) / 2 + buffer / 2
  const bHalfD = (b.rotationY % 180 === 0 ? b.depth : b.width) / 2 + buffer / 2

  return Math.abs(a.x - b.x) < aHalfW + bHalfW && Math.abs(a.z - b.z) < aHalfD + bHalfD
}

/**
 * Checks if a segment between two points intersects any rack or solid furniture obstacle on the same floor.
 */
export function segmentHitsObstacle(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  obstacles: Array<{ x: number; z: number; width: number; depth: number; rotationY?: number }>,
): boolean {
  const steps = 14
  for (const obs of obstacles) {
    const rot = Math.abs(Math.round(obs.rotationY ?? 0))
    const halfW = (rot % 180 === 90 ? obs.depth : obs.width) / 2
    const halfD = (rot % 180 === 90 ? obs.width : obs.depth) / 2
    const minX = obs.x - halfW
    const maxX = obs.x + halfW
    const minZ = obs.z - halfD
    const maxZ = obs.z + halfD

    for (let i = 1; i < steps; i++) {
      const t = i / steps
      const px = ax + (bx - ax) * t
      const pz = az + (bz - az) * t
      if (px >= minX && px <= maxX && pz >= minZ && pz <= maxZ) {
        return true
      }
    }
  }
  return false
}

/**
 * Ensures dynamically edited/added racks and checkpoints connect cleanly to nearest clear corridor nodes.
 */
export function buildEffectiveGraph(layout: LibraryLayout): {
  nodes: Map<string, NavigationNode>
  adjacency: Map<string, Array<{ to: string; edge: NavigationEdge }>>
} {
  const nodes = new Map<string, NavigationNode>()
  for (const node of layout.nodes) {
    nodes.set(node.id, node)
  }

  const adjacency = new Map<string, Array<{ to: string; edge: NavigationEdge }>>()
  const pushEdge = (edge: NavigationEdge) => {
    if (!nodes.has(edge.from) || !nodes.has(edge.to)) {
      return
    }
    const listA = adjacency.get(edge.from) ?? []
    listA.push({ to: edge.to, edge })
    adjacency.set(edge.from, listA)

    const listB = adjacency.get(edge.to) ?? []
    listB.push({ to: edge.from, edge: { ...edge, from: edge.to, to: edge.from } })
    adjacency.set(edge.to, listB)
  }

  const getFloorObstacles = (floorId: string) => [
    ...layout.racks.filter((r) => r.floorId === floorId),
    ...layout.fixtures.filter(
      (f) =>
        f.floorId === floorId &&
        (f.kind === 'wall' || f.kind === 'table' || f.kind === 'reception' || f.kind === 'counter'),
    ),
  ]

  // Keep valid non-blocked static edges
  for (const edge of layout.edges) {
    const a = nodes.get(edge.from)
    const b = nodes.get(edge.to)
    if (!a || !b) continue
    if (!edge.isVertical && a.floorId === b.floorId) {
      const blocked = segmentHitsObstacle(a.x, a.z, b.x, b.z, getFloorObstacles(a.floorId))
      if (blocked) continue
    }
    pushEdge(edge)
  }

  // Connect any isolated rack-access or checkpoint nodes to nearest walkable floor corridor
  for (const node of layout.nodes) {
    const existing = adjacency.get(node.id) ?? []
    if (existing.length > 0) continue
    const sameFloorCorridors = layout.nodes
      .filter((other) => other.floorId === node.floorId && other.id !== node.id)
      .map((other) => ({
        other,
        distance: Math.hypot(other.x - node.x, other.z - node.z),
      }))
      .sort((a, b) => a.distance - b.distance)

    const obstacles = getFloorObstacles(node.floorId)
    for (const candidate of sameFloorCorridors.slice(0, 4)) {
      const blocked = segmentHitsObstacle(
        node.x,
        node.z,
        candidate.other.x,
        candidate.other.z,
        obstacles,
      )
      if (!blocked) {
        pushEdge({
          from: node.id,
          to: candidate.other.id,
          weight: Number(candidate.distance.toFixed(2)),
          accessible: true,
        })
        break
      }
    }
  }

  return { nodes, adjacency }
}

/**
 * Executes A* pathfinding across multi-floor library corridors, stairs, and elevators.
 */
export function findShortestRoute(params: {
  layout: LibraryLayout
  startNodeId: string
  destinationNodeId: string
  accessibleOnly?: boolean
  destinationRackId?: string
  destinationShelfNumber?: number
}): NavigationRoute {
  const {
    layout,
    startNodeId,
    destinationNodeId,
    accessibleOnly = false,
    destinationRackId,
    destinationShelfNumber,
  } = params

  const floorsMap = new Map(layout.floors.map((f) => [f.id, f]))
  const { nodes, adjacency } = buildEffectiveGraph(layout)

  const startNode = nodes.get(startNodeId)
  const goalNode = nodes.get(destinationNodeId)

  if (!startNode || !goalNode) {
    return {
      id: `route-invalid-${Date.now()}`,
      startNodeId,
      destinationNodeId,
      destinationRackId,
      destinationShelfNumber,
      accessibleOnly,
      nodeIds: [],
      steps: [],
      totalDistanceMeters: 0,
      estimatedSeconds: 0,
      reachable: false,
      errorReason: 'Start or destination location could not be found in the current layout.',
    }
  }

  if (startNodeId === destinationNodeId) {
    const floorName = floorsMap.get(startNode.floorId)?.shortName ?? startNode.floorId
    return {
      id: `route-${startNodeId}-${destinationNodeId}`,
      startNodeId,
      destinationNodeId,
      destinationRackId,
      destinationShelfNumber,
      accessibleOnly,
      nodeIds: [startNodeId],
      steps: [
        {
          nodeId: startNode.id,
          floorId: startNode.floorId,
          floorName,
          instruction: `You are already at ${startNode.label}.`,
          distanceMeters: 0,
          x: startNode.x,
          z: startNode.z,
        },
      ],
      totalDistanceMeters: 0,
      estimatedSeconds: 0,
      reachable: true,
    }
  }

  const openSet = new Set<string>([startNodeId])
  const cameFrom = new Map<string, { prevId: string; edge: NavigationEdge }>()
  const gScore = new Map<string, number>([[startNodeId, 0]])
  const fScore = new Map<string, number>([[startNodeId, heuristic(startNode, goalNode, floorsMap)]])

  while (openSet.size > 0) {
    let currentId = ''
    let bestF = Number.POSITIVE_INFINITY
    for (const candidateId of openSet) {
      const score = fScore.get(candidateId) ?? Number.POSITIVE_INFINITY
      if (score < bestF) {
        bestF = score
        currentId = candidateId
      }
    }

    if (currentId === destinationNodeId) {
      const pathIds: string[] = [currentId]
      const edgesUsed: NavigationEdge[] = []
      let cursor = currentId
      while (cameFrom.has(cursor)) {
        const entry = cameFrom.get(cursor)!
        edgesUsed.unshift(entry.edge)
        cursor = entry.prevId
        pathIds.unshift(cursor)
      }

      const steps: NavigationStep[] = []
      let totalDistanceMeters = 0

      for (let i = 0; i < pathIds.length; i++) {
        const node = nodes.get(pathIds[i])!
        const floorName = floorsMap.get(node.floorId)?.shortName ?? node.floorId
        if (i === 0) {
          steps.push({
            nodeId: node.id,
            floorId: node.floorId,
            floorName,
            instruction: `Start at ${node.label} (${floorName}).`,
            distanceMeters: 0,
            x: node.x,
            z: node.z,
          })
          continue
        }

        const prevNode = nodes.get(pathIds[i - 1])!
        const edge = edgesUsed[i - 1]
        totalDistanceMeters += edge.weight

        let instruction: string
        if (edge.isVertical) {
          const modeLabel = edge.verticalKind === 'elevator' ? 'elevator' : 'stairs'
          instruction = `Take the ${modeLabel} to ${floorName} (${node.label}).`
        } else if (i === pathIds.length - 1) {
          const rackSuffix = destinationShelfNumber ? ` — Shelf ${destinationShelfNumber}` : ''
          instruction = `Arrive at ${node.label}${rackSuffix}.`
        } else if (Math.abs(node.x - prevNode.x) > Math.abs(node.z - prevNode.z)) {
          const dir = node.x > prevNode.x ? 'east' : 'west'
          instruction = `Walk ${edge.weight.toFixed(1)}m ${dir} toward ${node.label}.`
        } else {
          const dir = node.z > prevNode.z ? 'south' : 'north'
          instruction = `Walk ${edge.weight.toFixed(1)}m ${dir} toward ${node.label}.`
        }

        steps.push({
          nodeId: node.id,
          floorId: node.floorId,
          floorName,
          instruction,
          distanceMeters: Number(edge.weight.toFixed(1)),
          x: node.x,
          z: node.z,
          isFloorTransition: Boolean(edge.isVertical),
        })
      }

      const roundedDist = Number(totalDistanceMeters.toFixed(1))
      const estimatedSeconds = Math.max(5, Math.round(roundedDist / WALKING_SPEED_MPS))

      return {
        id: `route-${startNodeId}-${destinationNodeId}-${accessibleOnly ? 'acc' : 'std'}`,
        startNodeId,
        destinationNodeId,
        destinationRackId,
        destinationShelfNumber,
        accessibleOnly,
        nodeIds: pathIds,
        steps,
        totalDistanceMeters: roundedDist,
        estimatedSeconds,
        reachable: true,
      }
    }

    openSet.delete(currentId)
    const neighbors = adjacency.get(currentId) ?? []
    for (const { to, edge } of neighbors) {
      if (accessibleOnly && !edge.accessible) {
        continue
      }
      const nextNode = nodes.get(to)
      if (!nextNode) continue
      if (accessibleOnly && nextNode.accessible === false) {
        continue
      }

      const tentativeG = (gScore.get(currentId) ?? Number.POSITIVE_INFINITY) + edge.weight
      if (tentativeG < (gScore.get(to) ?? Number.POSITIVE_INFINITY)) {
        cameFrom.set(to, { prevId: currentId, edge })
        gScore.set(to, tentativeG)
        fScore.set(to, tentativeG + heuristic(nextNode, goalNode, floorsMap))
        openSet.add(to)
      }
    }
  }

  return {
    id: `route-unreachable-${Date.now()}`,
    startNodeId,
    destinationNodeId,
    destinationRackId,
    destinationShelfNumber,
    accessibleOnly,
    nodeIds: [],
    steps: [],
    totalDistanceMeters: 0,
    estimatedSeconds: 0,
    reachable: false,
    errorReason:
      'No walkable path found between these points. Check for blocked aisles or disabled floor links.',
  }
}

export interface LayoutValidationResult {
  valid: boolean
  overlappingRackPairs: Array<[string, string]>
  unreachableRackCodes: string[]
  warnings: string[]
}

/**
 * Validates library layout geometry for rack collisions and unreachable destinations.
 */
export function validateLibraryLayout(
  layout: LibraryLayout,
  startNodeId = 'node-f1-entrance',
): LayoutValidationResult {
  const overlappingRackPairs: Array<[string, string]> = []
  const unreachableRackCodes: string[] = []
  const warnings: string[] = []

  for (let i = 0; i < layout.racks.length; i++) {
    for (let j = i + 1; j < layout.racks.length; j++) {
      if (racksOverlap(layout.racks[i], layout.racks[j])) {
        overlappingRackPairs.push([layout.racks[i].code, layout.racks[j].code])
        warnings.push(
          `Racks ${layout.racks[i].code} and ${layout.racks[j].code} overlap or lack aisle clearance.`,
        )
      }
    }
  }

  for (const rack of layout.racks) {
    const route = findShortestRoute({
      layout,
      startNodeId,
      destinationNodeId: rack.accessNodeId,
      accessibleOnly: false,
    })
    if (!route.reachable) {
      unreachableRackCodes.push(rack.code)
      warnings.push(`Rack ${rack.code} (${rack.floorId}) is unreachable from the main entrance.`)
    }
  }

  return {
    valid: overlappingRackPairs.length === 0 && unreachableRackCodes.length === 0,
    overlappingRackPairs,
    unreachableRackCodes,
    warnings,
  }
}
