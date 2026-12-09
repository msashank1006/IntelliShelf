import { useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { LibraryLayout } from '@/types/library'

interface Hero3DPreviewProps {
  layout: LibraryLayout
  floorId: string
  highlightRackId: string
}

function MiniFloorScene({ layout, floorId, highlightRackId }: Hero3DPreviewProps) {
  const racks = useMemo(
    () => layout.racks.filter((r) => r.floorId === floorId),
    [layout.racks, floorId],
  )
  const fixtures = useMemo(
    () =>
      layout.fixtures.filter(
        (f) => f.floorId === floorId && f.kind !== 'wall' && f.kind !== 'window',
      ),
    [layout.fixtures, floorId],
  )
  const targetRack = racks.find((r) => r.id === highlightRackId) ?? racks[0]
  const startNode = layout.nodes.find((n) => n.floorId === floorId)

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[10, 16, 10]} intensity={1.1} />

      {/* Floor slab */}
      <mesh position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[28, 0.3, 20]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
      </mesh>

      {/* Subtle outer trim */}
      <mesh position={[0, -0.02, -9.8]}>
        <boxGeometry args={[28, 1.4, 0.25]} />
        <meshStandardMaterial color="#cbd5e1" transparent opacity={0.45} />
      </mesh>

      {/* Library fixtures */}
      {fixtures.map((fixture) => (
        <mesh key={fixture.id} position={[fixture.x, Math.min(fixture.height, 1.4) / 2, fixture.z]}>
          <boxGeometry args={[fixture.width, Math.min(fixture.height, 1.4), fixture.depth]} />
          <meshStandardMaterial
            color={
              fixture.kind === 'elevator'
                ? '#06b6d4'
                : fixture.kind === 'stairs'
                  ? '#64748b'
                  : '#94a3b8'
            }
          />
        </mesh>
      ))}

      {/* Racks */}
      {racks.map((rack) => {
        const isTarget = rack.id === targetRack?.id
        return (
          <mesh key={rack.id} position={[rack.x, 1.05, rack.z]}>
            <boxGeometry args={[rack.width, 2.1, rack.depth]} />
            <meshStandardMaterial color={isTarget ? '#0d9488' : '#78350f'} roughness={0.6} />
          </mesh>
        )
      })}

      {/* Sample directional beacon */}
      {targetRack ? (
        <mesh position={[targetRack.x, 2.8, targetRack.z]}>
          <sphereGeometry args={[0.45, 20, 20]} />
          <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.6} />
        </mesh>
      ) : null}

      {startNode ? (
        <mesh position={[startNode.x, 0.25, startNode.z]}>
          <cylinderGeometry args={[0.5, 0.5, 0.25, 20]} />
          <meshStandardMaterial color="#2563eb" emissive="#2563eb" emissiveIntensity={0.4} />
        </mesh>
      ) : null}

      <OrbitControls
        enablePan={false}
        minDistance={12}
        maxDistance={32}
        maxPolarAngle={Math.PI / 2.2}
      />
    </>
  )
}

export function Hero3DPreview(props: Hero3DPreviewProps) {
  return (
    <Canvas camera={{ position: [14, 14, 16], fov: 42 }} dpr={[1, 1.5]}>
      <MiniFloorScene {...props} />
    </Canvas>
  )
}
