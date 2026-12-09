import { useEffect, useMemo, useRef } from 'react'
import { Html, Line, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { LibraryLayout, NavigationRoute, Rack } from '@/types/library'

export type NavigationViewMode = 'overview' | 'walkthrough' | 'shelf-locator'

export interface Library3DSceneProps {
  layout: LibraryLayout
  activeFloorId: string
  route: NavigationRoute
  mode: NavigationViewMode
  highlightRackId: string | null
  highlightShelfNumber: number | null
  walkthroughPlaying: boolean
  walkthroughProgress: number
  walkthroughSpeed: number
  onWalkthroughProgress: (next: number) => void
  onWalkthroughEnd: () => void
  zoomCommand: { id: number; delta: number } | null
  resetCommandId: number
  showAllFloors?: boolean
}

const BOOK_SPINE_COLORS = ['#2563eb', '#0d9488', '#06b6d4', '#f59e0b', '#dc2626', '#475569']

function RackMesh({
  rack,
  elevationY,
  isTarget,
  highlightShelfNumber,
}: {
  rack: Rack
  elevationY: number
  isTarget: boolean
  highlightShelfNumber: number | null
}) {
  const shelfHeight = 2.2
  const shelfLevels = useMemo(
    () => Array.from({ length: rack.shelfCount }, (_, i) => i + 1),
    [rack.shelfCount],
  )

  return (
    <group
      position={[rack.x, elevationY, rack.z]}
      rotation={[0, (rack.rotationY * Math.PI) / 180, 0]}
    >
      {/* Rack outer frame */}
      <mesh position={[-rack.width / 2 + 0.06, shelfHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.1, shelfHeight, rack.depth]} />
        <meshStandardMaterial color={isTarget ? '#0d9488' : '#7c4a2d'} roughness={0.65} />
      </mesh>
      <mesh position={[rack.width / 2 - 0.06, shelfHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.1, shelfHeight, rack.depth]} />
        <meshStandardMaterial color={isTarget ? '#0d9488' : '#7c4a2d'} roughness={0.65} />
      </mesh>
      <mesh position={[0, shelfHeight, 0]} castShadow>
        <boxGeometry args={[rack.width, 0.08, rack.depth]} />
        <meshStandardMaterial color={isTarget ? '#0f766e' : '#653b22'} roughness={0.65} />
      </mesh>

      {/* Individual shelves + procedural books */}
      {shelfLevels.map((shelfNum) => {
        const y = 0.25 + ((shelfNum - 1) / Math.max(1, rack.shelfCount)) * (shelfHeight - 0.35)
        const isHighlightedShelf = isTarget && highlightShelfNumber === shelfNum
        return (
          <group key={shelfNum} position={[0, y, 0]}>
            <mesh receiveShadow>
              <boxGeometry args={[rack.width - 0.12, 0.06, rack.depth - 0.04]} />
              <meshStandardMaterial
                color={isHighlightedShelf ? '#06b6d4' : '#9a5f3b'}
                emissive={isHighlightedShelf ? '#06b6d4' : '#000000'}
                emissiveIntensity={isHighlightedShelf ? 0.8 : 0}
                roughness={0.55}
              />
            </mesh>

            {/* Sample books arranged on each shelf */}
            {Array.from({ length: 8 }, (_, bIdx) => {
              const bx = -rack.width / 2 + 0.36 + bIdx * ((rack.width - 0.72) / 7)
              const color = isHighlightedShelf
                ? '#f59e0b'
                : BOOK_SPINE_COLORS[(shelfNum + bIdx) % BOOK_SPINE_COLORS.length]
              return (
                <mesh key={bIdx} position={[bx, 0.18, 0]} castShadow>
                  <boxGeometry args={[0.18, 0.3, rack.depth * 0.65]} />
                  <meshStandardMaterial
                    color={color}
                    emissive={isHighlightedShelf ? '#f59e0b' : '#000000'}
                    emissiveIntensity={isHighlightedShelf ? 0.35 : 0}
                    roughness={0.5}
                  />
                </mesh>
              )
            })}
          </group>
        )
      })}

      {/* Floating Rack Label */}
      <Html position={[0, shelfHeight + 0.55, 0]} center distanceFactor={18}>
        <div
          className={`pointer-events-none rounded-md border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap shadow-sm ${
            isTarget
              ? 'border-cyan-300 bg-teal-600 text-white'
              : 'border-slate-300 bg-white/90 text-slate-800 dark:border-slate-600 dark:bg-slate-900/90 dark:text-slate-100'
          }`}
        >
          Rack {rack.code}
          {isTarget && highlightShelfNumber ? ` · Shelf ${highlightShelfNumber}` : ''}
        </div>
      </Html>

      {/* Destination Pin Beacon */}
      {isTarget ? (
        <group position={[0, shelfHeight + 1.15, 0]}>
          <mesh>
            <coneGeometry args={[0.28, 0.6, 16]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, 0.45, 0]}>
            <sphereGeometry args={[0.32, 16, 16]} />
            <meshStandardMaterial color="#16a34a" emissive="#16a34a" emissiveIntensity={0.45} />
          </mesh>
        </group>
      ) : null}
    </group>
  )
}

function CameraController({
  mode,
  layout,
  activeFloorId,
  route,
  highlightRackId,
  walkthroughPlaying,
  walkthroughProgress,
  walkthroughSpeed,
  onWalkthroughProgress,
  onWalkthroughEnd,
  zoomCommand,
  resetCommandId,
}: Omit<Library3DSceneProps, 'highlightShelfNumber' | 'showAllFloors'>) {
  const { camera } = useThree()
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const floorElevation = layout.floors.find((f) => f.id === activeFloorId)?.elevationY ?? 0

  const routePoints = useMemo(() => {
    const floorMap = new Map(layout.floors.map((f) => [f.id, f.elevationY]))
    const nodeMap = new Map(layout.nodes.map((n) => [n.id, n]))
    return route.nodeIds
      .map((id) => nodeMap.get(id))
      .filter((n): n is NonNullable<typeof n> => Boolean(n))
      .map((n) => new THREE.Vector3(n.x, (floorMap.get(n.floorId) ?? 0) + 1.65, n.z))
  }, [layout.floors, layout.nodes, route.nodeIds])

  // Snap camera on mode / floor / reset change
  useEffect(() => {
    const controls = controlsRef.current
    if (mode === 'overview') {
      camera.position.set(14, floorElevation + 15, 16)
      if (controls) {
        controls.target.set(-1, floorElevation, 0)
        controls.update()
      }
    } else if (mode === 'shelf-locator') {
      const targetRack =
        layout.racks.find((r) => r.id === highlightRackId) ??
        layout.racks.find((r) => r.floorId === activeFloorId)
      if (targetRack) {
        const rackY =
          layout.floors.find((f) => f.id === targetRack.floorId)?.elevationY ?? floorElevation
        camera.position.set(targetRack.x + 3.8, rackY + 3.1, targetRack.z + 4.4)
        if (controls) {
          controls.target.set(targetRack.x, rackY + 1.2, targetRack.z)
          controls.update()
        }
      }
    }
  }, [
    mode,
    activeFloorId,
    floorElevation,
    highlightRackId,
    layout.floors,
    layout.racks,
    resetCommandId,
    camera,
  ])

  // Handle zoom buttons
  useEffect(() => {
    if (!zoomCommand || mode === 'walkthrough') return
    const controls = controlsRef.current
    if (!controls) return
    const direction = new THREE.Vector3()
      .subVectors(camera.position, controls.target)
      .multiplyScalar(zoomCommand.delta > 0 ? 0.82 : 1.2)
    if (direction.length() >= 4 && direction.length() <= 45) {
      camera.position.copy(controls.target).add(direction)
      controls.update()
    }
  }, [zoomCommand, camera, mode])

  // First-person animated walkthrough along A* path
  useFrame((_, delta) => {
    if (mode !== 'walkthrough' || routePoints.length < 2) {
      return
    }
    let nextT = walkthroughProgress
    if (walkthroughPlaying) {
      nextT =
        walkthroughProgress +
        (delta * 0.14 * walkthroughSpeed) / Math.max(1, routePoints.length / 6)
      if (nextT >= 1) {
        onWalkthroughProgress(1)
        onWalkthroughEnd()
        nextT = 1
      } else {
        onWalkthroughProgress(nextT)
      }
    }

    const totalSegments = routePoints.length - 1
    const scaled = Math.min(0.999, Math.max(0, nextT)) * totalSegments
    const segIdx = Math.floor(scaled)
    const segAlpha = scaled - segIdx
    const current = routePoints[segIdx]
    const next = routePoints[Math.min(segIdx + 1, routePoints.length - 1)]

    const pos = new THREE.Vector3().lerpVectors(current, next, segAlpha)
    camera.position.copy(pos)
    const lookTarget = new THREE.Vector3(next.x, next.y - 0.15, next.z)
    if (pos.distanceTo(lookTarget) > 0.1) {
      camera.lookAt(lookTarget)
    }
  })

  if (mode === 'walkthrough') {
    return null
  }

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      minDistance={4}
      maxDistance={42}
      maxPolarAngle={Math.PI / 2.08}
    />
  )
}

function LibraryEnvironment(props: Library3DSceneProps) {
  const { layout, activeFloorId, route, highlightRackId, highlightShelfNumber, showAllFloors } =
    props

  const visibleFloors = useMemo(
    () => (showAllFloors ? layout.floors : layout.floors.filter((f) => f.id === activeFloorId)),
    [layout.floors, activeFloorId, showAllFloors],
  )

  const floorElevationMap = useMemo(
    () => new Map(layout.floors.map((f) => [f.id, f.elevationY])),
    [layout.floors],
  )

  const routeSegments = useMemo(() => {
    if (!route.reachable || route.nodeIds.length < 2) return []
    const nodeMap = new Map(layout.nodes.map((n) => [n.id, n]))
    const pts: THREE.Vector3[] = []
    for (const id of route.nodeIds) {
      const node = nodeMap.get(id)
      if (!node) continue
      const y = (floorElevationMap.get(node.floorId) ?? 0) + 0.18
      pts.push(new THREE.Vector3(node.x, y, node.z))
    }
    return pts
  }, [layout.nodes, route, floorElevationMap])

  const startNode = layout.nodes.find((n) => n.id === route.startNodeId)
  const startElev = startNode ? (floorElevationMap.get(startNode.floorId) ?? 0) : 0

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[14, 24, 14]} intensity={1.15} castShadow />
      <directionalLight position={[-12, 14, -10]} intensity={0.35} />

      {visibleFloors.map((floor) => {
        const floorRacks = layout.racks.filter((r) => r.floorId === floor.id)
        const floorFixtures = layout.fixtures.filter((f) => f.floorId === floor.id)
        const floorSections = layout.sections.filter((s) => s.floorId === floor.id)

        return (
          <group key={floor.id}>
            {/* Floor slab */}
            <mesh position={[0, floor.elevationY - 0.15, 0]} receiveShadow>
              <boxGeometry args={[floor.width, 0.3, floor.depth]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
            </mesh>

            {/* Subject Section Floor Tints */}
            {floorSections.map((section) => (
              <mesh
                key={section.id}
                position={[section.bounds.x, floor.elevationY + 0.01, section.bounds.z]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <planeGeometry args={[section.bounds.width, section.bounds.depth]} />
                <meshStandardMaterial color={section.color} transparent opacity={0.08} />
              </mesh>
            ))}

            {/* Architecture & Furniture */}
            {floorFixtures.map((fixture) => {
              const isWall = fixture.kind === 'wall' || fixture.kind === 'window'
              const height = isWall ? 1.45 : fixture.height
              let color = '#94a3b8'
              let opacity = 1
              let transparent = false

              if (fixture.kind === 'wall') {
                color = '#cbd5e1'
                opacity = 0.42
                transparent = true
              } else if (fixture.kind === 'window') {
                color = '#7dd3fc'
                opacity = 0.3
                transparent = true
              } else if (fixture.kind === 'reception' || fixture.kind === 'counter') {
                color = '#1e293b'
              } else if (fixture.kind === 'table') {
                color = '#b45309'
              } else if (fixture.kind === 'chair') {
                color = '#475569'
              } else if (fixture.kind === 'stairs') {
                color = '#64748b'
              } else if (fixture.kind === 'elevator') {
                color = '#06b6d4'
              } else if (fixture.kind === 'entrance') {
                color = '#0d9488'
              }

              return (
                <mesh
                  key={fixture.id}
                  position={[fixture.x, floor.elevationY + height / 2, fixture.z]}
                  castShadow={!isWall}
                  receiveShadow
                >
                  <boxGeometry args={[fixture.width, height, fixture.depth]} />
                  <meshStandardMaterial
                    color={color}
                    transparent={transparent}
                    opacity={opacity}
                    roughness={0.65}
                  />
                </mesh>
              )
            })}

            {/* Racks */}
            {floorRacks.map((rack) => (
              <RackMesh
                key={rack.id}
                rack={rack}
                elevationY={floor.elevationY}
                isTarget={rack.id === highlightRackId}
                highlightShelfNumber={highlightShelfNumber}
              />
            ))}
          </group>
        )
      })}

      {/* Smooth Blue A* Route Line + Directional White Markers */}
      {routeSegments.length >= 2 ? (
        <>
          <Line points={routeSegments} color="#2563eb" lineWidth={5} />
          {routeSegments.slice(0, -1).map((pt, idx) => {
            const next = routeSegments[idx + 1]
            const mid = new THREE.Vector3().lerpVectors(pt, next, 0.5)
            const angle = Math.atan2(next.x - pt.x, next.z - pt.z)
            return (
              <mesh
                key={idx}
                position={[mid.x, mid.y + 0.08, mid.z]}
                rotation={[Math.PI / 2, 0, -angle]}
              >
                <coneGeometry args={[0.18, 0.42, 8]} />
                <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
              </mesh>
            )
          })}
        </>
      ) : null}

      {/* Blue Starting Position Marker */}
      {startNode ? (
        <group position={[startNode.x, startElev + 0.25, startNode.z]}>
          <mesh>
            <cylinderGeometry args={[0.45, 0.45, 0.25, 24]} />
            <meshStandardMaterial color="#2563eb" emissive="#2563eb" emissiveIntensity={0.5} />
          </mesh>
          <Html position={[0, 0.9, 0]} center distanceFactor={18}>
            <div className="pointer-events-none rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-bold whitespace-nowrap text-white shadow">
              You · {startNode.label}
            </div>
          </Html>
        </group>
      ) : null}

      <CameraController {...props} />
    </>
  )
}

export function Library3DScene(props: Library3DSceneProps) {
  return (
    <Canvas shadows camera={{ position: [14, 15, 16], fov: 45 }} dpr={[1, 1.5]}>
      <LibraryEnvironment {...props} />
    </Canvas>
  )
}
