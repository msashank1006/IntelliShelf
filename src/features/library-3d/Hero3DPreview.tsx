import { useMemo } from 'react'
import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import type { LibraryLayout } from '@/types/library'

interface Hero3DPreviewProps {
  layout: LibraryLayout
  floorId: string
  highlightRackId: string
}

function MiniFloorScene({ layout, floorId, highlightRackId }: Hero3DPreviewProps) {
  const floor = layout.floors.find((f) => f.id === floorId) ?? layout.floors[0]
  const racks = useMemo(
    () => layout.racks.filter((r) => r.floorId === floor.id),
    [layout.racks, floor.id],
  )
  const fixtures = useMemo(
    () =>
      layout.fixtures.filter(
        (f) => f.floorId === floor.id && f.kind !== 'wall' && f.kind !== 'window',
      ),
    [layout.fixtures, floor.id],
  )
  const targetRack = racks.find((r) => r.id === highlightRackId) ?? racks[0]
  const startNode = layout.nodes.find((n) => n.floorId === floor.id)

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[12, 18, 12]} intensity={1.1} />

      <mesh position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[floor.width, 0.3, floor.depth]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.85} />
      </mesh>
      <gridHelper args={[floor.width, 20, '#cbd5e1', '#e2e8f0']} position={[0, 0.01, 0]} />

      {fixtures.map((fixture) => (
        <mesh key={fixture.id} position={[fixture.x, Math.min(fixture.height, 1.3) / 2, fixture.z]}>
          <boxGeometry args={[fixture.width, Math.min(fixture.height, 1.3), fixture.depth]} />
          <meshStandardMaterial
            color={
              fixture.kind === 'table'
                ? '#b45309'
                : fixture.kind === 'entrance'
                  ? '#0d9488'
                  : '#64748b'
            }
          />
        </mesh>
      ))}

      {racks.map((rack) => {
        const isTarget = rack.id === targetRack?.id
        return (
          <mesh key={rack.id} position={[rack.x, 1.05, rack.z]}>
            <boxGeometry args={[rack.width, 2.1, rack.depth]} />
            <meshStandardMaterial color={isTarget ? '#0d9488' : '#78350f'} roughness={0.6} />
          </mesh>
        )
      })}

      {targetRack ? (
        <mesh position={[targetRack.x, 2.7, targetRack.z]}>
          <sphereGeometry args={[0.42, 18, 18]} />
          <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.65} />
        </mesh>
      ) : null}

      {startNode ? (
        <mesh position={[startNode.x, 0.25, startNode.z]}>
          <cylinderGeometry args={[0.5, 0.5, 0.25, 20]} />
          <meshStandardMaterial color="#2563eb" emissive="#2563eb" emissiveIntensity={0.45} />
        </mesh>
      ) : null}

      <OrbitControls
        enablePan={false}
        minDistance={14}
        maxDistance={38}
        maxPolarAngle={Math.PI / 2.2}
      />
    </>
  )
}

export function Hero3DPreview(props: Hero3DPreviewProps) {
  return (
    <Canvas camera={{ position: [16, 16, 18], fov: 42 }} dpr={[1, 1.5]}>
      <MiniFloorScene {...props} />
    </Canvas>
  )
}
