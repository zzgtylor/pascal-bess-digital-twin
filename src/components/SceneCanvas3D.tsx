import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, Line, OrbitControls, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {
  CAMERA_WAYPOINTS,
  COMPLIANCE_CLEARANCE_RULES,
  EQUIPMENT_SPECS,
} from '../domain/stationData'
import type {
  CameraWaypointId,
  ClimatePresetId,
  EquipmentId,
  EquipmentTelemetry,
  EvaluatedPrimitiveMesh,
  OperationalSeverity,
  ParsedPascalScene,
  ParsedProceduralItem,
  ParsedWallNode,
  RenderStyleMode,
} from '../domain/types'

export interface SceneCanvas3DProps {
  sceneData: ParsedPascalScene
  telemetryById: Record<EquipmentId, EquipmentTelemetry>
  selectedId: EquipmentId | null
  onSelect: (id: EquipmentId | null) => void
  renderStyle: RenderStyleMode
  climate: ClimatePresetId
  showComplianceRulers?: boolean
  showPowerFlow?: boolean
  cameraWaypoint?: CameraWaypointId
  cameraOverride?: {
    position: [number, number, number]
    target: [number, number, number]
  } | null
  autoOrbit?: boolean
}

function severityHex(severity: OperationalSeverity): string {
  switch (severity) {
    case 'critical':
      return '#ef4444'
    case 'alarm':
      return '#f97316'
    case 'warning':
      return '#eab308'
    default:
      return '#10b981'
  }
}

function getClimateTheme(climate: ClimatePresetId, style: RenderStyleMode) {
  if (style === 'whitebox') {
    return {
      bg: '#f1f5f9',
      fog: '#e2e8f0',
      ground: '#e2e8f0',
      yard: '#cbd5e1',
      ambient: 0.95,
      sunColor: '#ffffff',
      sunIntensity: 1.15,
      sunPos: [25, 38, 22] as [number, number, number],
      gridPrimary: '#94a3b8',
      gridSecondary: '#cbd5e1',
    }
  }
  if (style === 'engineering') {
    return {
      bg: '#060d1a',
      fog: '#060d1a',
      ground: '#0b1528',
      yard: '#17253d',
      ambient: 0.68,
      sunColor: '#e0f2fe',
      sunIntensity: 1.35,
      sunPos: [28, 36, 24] as [number, number, number],
      gridPrimary: '#1e3a5f',
      gridSecondary: '#0f233d',
    }
  }
  switch (climate) {
    case 'desert':
      return {
        bg: '#2b1c12',
        fog: '#452b18',
        ground: '#7c5333',
        yard: '#473c35',
        ambient: 0.78,
        sunColor: '#fdba74',
        sunIntensity: 2.1,
        sunPos: [38, 19, -24] as [number, number, number],
        gridPrimary: '#9a6b44',
        gridSecondary: '#6b492e',
      }
    case 'rainyNight':
      return {
        bg: '#050814',
        fog: '#091024',
        ground: '#0c1322',
        yard: '#131d2e',
        ambient: 0.34,
        sunColor: '#60a5fa',
        sunIntensity: 0.65,
        sunPos: [-20, 28, -18] as [number, number, number],
        gridPrimary: '#1e293b',
        gridSecondary: '#0f172a',
      }
    case 'coastalDawn':
      return {
        bg: '#0f2438',
        fog: '#19354f',
        ground: '#1e3347',
        yard: '#2a3d4f',
        ambient: 0.75,
        sunColor: '#bae6fd',
        sunIntensity: 1.65,
        sunPos: [-32, 22, 28] as [number, number, number],
        gridPrimary: '#334155',
        gridSecondary: '#1e293b',
      }
  }
}

function CameraRig({
  waypoint,
  cameraOverride,
  controlsRef,
}: {
  waypoint: CameraWaypointId
  cameraOverride?: {
    position: [number, number, number]
    target: [number, number, number]
  } | null
  controlsRef: React.RefObject<OrbitControlsImpl | null>
}) {
  const { camera } = useThree()
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_WAYPOINTS[waypoint].position))
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_WAYPOINTS[waypoint].target))
  const transitioning = useRef(false)

  useEffect(() => {
    const activePose = cameraOverride ?? CAMERA_WAYPOINTS[waypoint]
    desiredPos.current.set(...activePose.position)
    desiredTarget.current.set(...activePose.target)
    transitioning.current = true
  }, [waypoint, cameraOverride])

  useFrame((_, delta) => {
    if (!transitioning.current) return
    const alpha = 1 - Math.exp(-delta * 4.5)
    camera.position.lerp(desiredPos.current, alpha)
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget.current, alpha)
      controlsRef.current.update()
    }
    if (camera.position.distanceTo(desiredPos.current) < 0.12) {
      transitioning.current = false
    }
  })

  return null
}

function PrimitiveShape({
  mesh,
  renderStyle,
  beaconColor,
  isPulsing,
}: {
  mesh: EvaluatedPrimitiveMesh
  renderStyle: RenderStyleMode
  beaconColor: string
  isPulsing: boolean
}) {
  const pulseRef = useRef<THREE.MeshStandardMaterial | null>(null)

  useFrame(({ clock }) => {
    if (pulseRef.current && mesh.isBeacon) {
      const t = clock.getElapsedTime()
      pulseRef.current.emissiveIntensity = isPulsing
        ? 1.4 + Math.sin(t * 9) * 1.1
        : 0.75
    }
  })

  const whitebox = renderStyle === 'whitebox'
  const baseColor = whitebox ? '#f8fafc' : mesh.isBeacon ? beaconColor : mesh.color
  const metalness = whitebox ? 0.05 : mesh.finish === 'metal' ? 0.55 : 0.08
  const roughness = whitebox ? 0.85 : mesh.finish === 'glass' ? 0.15 : 0.42

  if (mesh.primitive === 'roundedBox') {
    return (
      <RoundedBox
        args={mesh.size}
        radius={0.03}
        smoothness={2}
        position={mesh.position}
        rotation={mesh.rotation}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={baseColor}
          metalness={metalness}
          roughness={roughness}
          wireframe={false}
        />
      </RoundedBox>
    )
  }

  if (mesh.primitive === 'cylinder') {
    const r = mesh.size[0] / 2
    return (
      <mesh position={mesh.position} rotation={mesh.rotation} castShadow receiveShadow>
        <cylinderGeometry args={[r, r, mesh.size[1], 18]} />
        <meshStandardMaterial color={baseColor} metalness={metalness} roughness={roughness} />
      </mesh>
    )
  }

  if (mesh.primitive === 'ellipsoid') {
    return (
      <mesh
        position={mesh.position}
        rotation={mesh.rotation}
        scale={[mesh.size[0] / 2, mesh.size[1] / 2, mesh.size[2] / 2]}
      >
        <sphereGeometry args={[1, 16, 16]} />
        <meshStandardMaterial
          ref={pulseRef}
          color={baseColor}
          emissive={whitebox ? '#94a3b8' : beaconColor}
          emissiveIntensity={whitebox ? 0 : 0.8}
          roughness={0.2}
        />
      </mesh>
    )
  }

  return (
    <mesh position={mesh.position} rotation={mesh.rotation} castShadow receiveShadow>
      <boxGeometry args={mesh.size} />
      <meshStandardMaterial color={baseColor} metalness={metalness} roughness={roughness} />
    </mesh>
  )
}

function DistanceScaledPin({
  position,
  worldPosition,
  selected,
  severity,
  hasFocalUnit,
  children,
}: {
  position: [number, number, number]
  worldPosition: [number, number, number]
  selected: boolean
  severity: OperationalSeverity
  hasFocalUnit: boolean
  children: ReactNode
}) {
  const divRef = useRef<HTMLDivElement | null>(null)
  const pinWorldPos = useMemo(
    () => new THREE.Vector3(worldPosition[0], worldPosition[1], worldPosition[2]),
    [worldPosition[0], worldPosition[1], worldPosition[2]]
  )

  useFrame(({ camera }) => {
    const el = divRef.current
    if (!el) return
    const d = camera.position.distanceTo(pinWorldPos)
    const clamped = Math.min(1.04, Math.max(0.76, 26 / Math.max(d, 1)))
    el.style.transform = `scale(${clamped})`
    el.style.opacity =
      d < 8.5 && !selected && severity === 'normal' && hasFocalUnit ? '0.25' : '1'
  })

  return (
    <Html position={position} center zIndexRange={[4, 0]}>
      <div ref={divRef}>{children}</div>
    </Html>
  )
}

function ProceduralAssetGroup({
  item,
  telemetry,
  selected,
  hasFocalUnit,
  renderStyle,
  climate,
  onSelect,
}: {
  item: ParsedProceduralItem
  telemetry?: EquipmentTelemetry
  selected: boolean
  hasFocalUnit: boolean
  renderStyle: RenderStyleMode
  climate: ClimatePresetId
  onSelect: (id: EquipmentId | null) => void
}) {
  const ringRef = useRef<THREE.Mesh | null>(null)
  const eqId = item.equipmentId
  const severity: OperationalSeverity = telemetry?.severity ?? 'normal'
  const bColor = severityHex(severity)
  const isAlert = severity === 'alarm' || severity === 'critical' || severity === 'warning'
  const isMast = item.name.toLowerCase().includes('mast')

  useFrame(({ clock }) => {
    if (ringRef.current && (isAlert || selected)) {
      const s = 1 + Math.sin(clock.getElapsedTime() * (severity === 'critical' ? 8 : 3.5)) * 0.08
      ringRef.current.scale.set(s, s, 1)
    }
  })

  return (
    <group
      position={item.position}
      rotation={item.rotation}
      onClick={(e) => {
        if (!eqId) return
        e.stopPropagation()
        onSelect(eqId)
      }}
    >
      {item.meshes.map((m) => (
        <PrimitiveShape
          key={m.key}
          mesh={m}
          renderStyle={renderStyle}
          beaconColor={bColor}
          isPulsing={severity !== 'normal'}
        />
      ))}

      {isMast && renderStyle === 'showroom' && climate === 'rainyNight' && (
        <pointLight position={[0, 7.3, 0]} intensity={26} distance={28} color="#bfdbfe" />
      )}

      {eqId && (selected || isAlert) && renderStyle !== 'whitebox' && (
        <mesh ref={ringRef} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.35, 3.65, 40]} />
          <meshBasicMaterial
            color={selected && severity === 'normal' ? '#38bdf8' : bColor}
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {eqId && severity === 'critical' && renderStyle !== 'whitebox' && (
        <pointLight position={[0, 3.6, 0]} intensity={18} distance={14} color="#ef4444" />
      )}

      {eqId && renderStyle !== 'whitebox' && (
        <DistanceScaledPin
          position={[0, 3.55, 0]}
          worldPosition={[item.position[0], item.position[1] + 3.55, item.position[2]]}
          selected={selected}
          severity={severity}
          hasFocalUnit={hasFocalUnit}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onSelect(eqId)
            }}
            className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold whitespace-nowrap border transition cursor-pointer shadow-lg ${
              severity === 'critical'
                ? 'bg-red-950/95 text-red-200 border-red-400 animate-pulse'
                : severity === 'alarm'
                  ? 'bg-orange-950/95 text-orange-200 border-orange-400'
                  : severity === 'warning'
                    ? 'bg-amber-950/95 text-amber-200 border-amber-400'
                    : selected
                      ? 'bg-sky-950/95 text-sky-200 border-sky-400'
                      : 'bg-slate-900/85 text-slate-200 border-slate-700/80 hover:border-sky-400'
            }`}
          >
            {eqId}
            {telemetry?.kind === 'bess_cabin'
              ? ` · ${telemetry.socPct.toFixed(0)}% · ${telemetry.maxCellTempC.toFixed(1)}°C`
              : telemetry?.kind === 'pcs_skid'
                ? ` · ${(telemetry.powerKw / 1000).toFixed(1)}MW`
                : ''}
          </button>
        </DistanceScaledPin>
      )}
    </group>
  )
}

function WallSegment({
  wall,
  renderStyle,
}: {
  wall: ParsedWallNode
  renderStyle: RenderStyleMode
}) {
  const dx = wall.end[0] - wall.start[0]
  const dz = wall.end[1] - wall.start[1]
  const length = Math.hypot(dx, dz)
  const angle = -Math.atan2(dz, dx)
  const cx = (wall.start[0] + wall.end[0]) / 2
  const cz = (wall.start[1] + wall.end[1]) / 2
  const whitebox = renderStyle === 'whitebox'

  return (
    <group position={[cx, 0, cz]} rotation={[0, angle, 0]}>
      <mesh position={[0, wall.height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, wall.height, wall.thickness]} />
        <meshStandardMaterial
          color={whitebox ? '#f1f5f9' : wall.color}
          roughness={0.78}
          metalness={0.05}
        />
      </mesh>
      {wall.openings.map((op) => {
        const localX = op.alongM - length / 2
        const isDoor = op.kind === 'door'
        return (
          <mesh
            key={op.id}
            position={[localX, isDoor ? op.height / 2 : op.centerY, 0]}
          >
            <boxGeometry args={[op.width, op.height, wall.thickness + 0.05]} />
            <meshStandardMaterial
              color={whitebox ? '#cbd5e1' : isDoor ? '#1e293b' : '#38bdf8'}
              metalness={isDoor ? 0.5 : 0.2}
              roughness={isDoor ? 0.45 : 0.12}
              transparent={!isDoor && !whitebox}
              opacity={!isDoor && !whitebox ? 0.65 : 1}
            />
          </mesh>
        )
      })}
    </group>
  )
}

function PowerFlowOverlay({
  telemetryById,
}: {
  telemetryById: Record<EquipmentId, EquipmentTelemetry>
}) {
  const links = useMemo(() => {
    const pairs: Array<{
      id: string
      points: Array<[number, number, number]>
      active: boolean
      alert: boolean
    }> = []
    for (const spec of Object.values(EQUIPMENT_SPECS)) {
      if (spec.kind === 'bess_cabin' && spec.pairedPcsId) {
        const pcs = EQUIPMENT_SPECS[spec.pairedPcsId]
        const t = telemetryById[spec.id]
        pairs.push({
          id: `${spec.id}->${pcs.id}`,
          points: [
            [spec.position[0] + 2.8, 0.25, spec.position[2]],
            [pcs.position[0] - 2.9, 0.25, pcs.position[2]],
          ],
          active: (t?.powerKw ?? 0) > 0 && (t?.dcContactorClosed ?? true),
          alert: t?.severity === 'critical' || t?.severity === 'alarm',
        })
      }
      if (spec.kind === 'pcs_skid') {
        const gis = EQUIPMENT_SPECS['GIS-35KV']
        const t = telemetryById[spec.id]
        pairs.push({
          id: `${spec.id}->GIS`,
          points: [
            [spec.position[0], 0.2, spec.position[2]],
            [spec.position[0], 0.2, 0],
            [-13.0, 0.2, 0],
            [gis.position[0] + 4.5, 0.2, gis.position[2]],
          ],
          active: (t?.powerKw ?? 0) > 0 && (t?.acBreakerClosed ?? true),
          alert: t?.severity === 'critical' || t?.severity === 'alarm',
        })
      }
    }
    return pairs
  }, [telemetryById])

  return (
    <group>
      {links.map((l) => (
        <Line
          key={l.id}
          points={l.points}
          color={l.alert ? '#ef4444' : l.active ? '#22d3ee' : '#475569'}
          lineWidth={l.active ? 2.2 : 1.2}
          dashed={!l.active}
          dashSize={0.5}
          gapSize={0.35}
        />
      ))}
    </group>
  )
}

function ComplianceRulersOverlay() {
  return (
    <group>
      {COMPLIANCE_CLEARANCE_RULES.map((rule) => {
        const mid: [number, number, number] = [
          (rule.fromPoint[0] + rule.toPoint[0]) / 2,
          (rule.fromPoint[1] + rule.toPoint[1]) / 2 + 0.6,
          (rule.fromPoint[2] + rule.toPoint[2]) / 2,
        ]
        return (
          <group key={rule.id}>
            <Line points={[rule.fromPoint, rule.toPoint]} color="#38bdf8" lineWidth={2.5} />
            <Html position={mid} center zIndexRange={[6, 0]}>
              <div className="px-2 py-0.5 rounded bg-sky-950/95 border border-sky-400 text-sky-100 text-[10px] font-mono whitespace-nowrap shadow">
                {rule.measuredM.toFixed(2)}m ≥ {rule.requiredMinM.toFixed(1)}m
              </div>
            </Html>
          </group>
        )
      })}
    </group>
  )
}

export function SceneCanvas3D({
  sceneData,
  telemetryById,
  selectedId,
  onSelect,
  renderStyle,
  climate,
  showComplianceRulers = false,
  showPowerFlow = true,
  cameraWaypoint = 'overview',
  cameraOverride = null,
  autoOrbit = false,
}: SceneCanvas3DProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const theme = getClimateTheme(climate, renderStyle)
  const whitebox = renderStyle === 'whitebox'
  const wetGround = renderStyle === 'showroom' && climate === 'rainyNight'

  const hasFocalUnit = useMemo(
    () =>
      selectedId !== null ||
      Object.values(telemetryById).some((t) => t.severity !== 'normal'),
    [selectedId, telemetryById]
  )

  const buildingPins: Array<{ id: EquipmentId; pos: [number, number, number] }> = [
    { id: 'GIS-35KV', pos: [-17.75, 4.75, -9.5] },
    { id: 'FIRE-PUMP', pos: [-18.5, 4.15, 9.5] },
  ]

  return (
    <div className="relative h-full w-full overflow-hidden isolate">
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ position: [32, 24, 30], fov: 42, near: 0.2, far: 240 }}
        onPointerMissed={() => onSelect(null)}
      >
      <color attach="background" args={[theme.bg]} />
      <fog attach="fog" args={[theme.fog, 48, 135]} />

      <ambientLight intensity={theme.ambient} />
      <directionalLight
        position={theme.sunPos}
        intensity={theme.sunIntensity}
        color={theme.sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-35}
        shadow-camera-right={35}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />
      <hemisphereLight
        args={[whitebox ? '#ffffff' : '#93c5fd', theme.ground, whitebox ? 0.5 : 0.35]}
      />

      <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial
          color={theme.ground}
          roughness={wetGround ? 0.18 : 0.92}
          metalness={wetGround ? 0.35 : 0.04}
        />
      </mesh>

      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[49, 35]} />
        <meshStandardMaterial
          color={theme.yard}
          roughness={wetGround ? 0.15 : 0.85}
          metalness={wetGround ? 0.42 : 0.06}
        />
      </mesh>

      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[39, 4.5]} />
        <meshStandardMaterial
          color={whitebox ? '#e2e8f0' : '#1e293b'}
          roughness={wetGround ? 0.12 : 0.78}
        />
      </mesh>

      {renderStyle !== 'showroom' && (
        <gridHelper
          args={[64, 32, theme.gridPrimary, theme.gridSecondary]}
          position={[0, 0.02, 0]}
        />
      )}

      {sceneData.walls.map((w) => (
        <WallSegment key={w.id} wall={w} renderStyle={renderStyle} />
      ))}

      {sceneData.roofSegments.map((r) => (
        <mesh
          key={r.id}
          position={[r.worldPosition[0], r.elevationY, r.worldPosition[2]]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[r.width + 0.4, 0.24, r.depth + 0.4]} />
          <meshStandardMaterial
            color={whitebox ? '#e2e8f0' : '#64748b'}
            roughness={0.65}
            metalness={0.15}
          />
        </mesh>
      ))}

      {sceneData.fences.map((f) => {
        const dx = f.end[0] - f.start[0]
        const dz = f.end[1] - f.start[1]
        const len = Math.hypot(dx, dz)
        const ang = -Math.atan2(dz, dx)
        const cx = (f.start[0] + f.end[0]) / 2
        const cz = (f.start[1] + f.end[1]) / 2
        return (
          <group key={f.id} position={[cx, 0, cz]} rotation={[0, ang, 0]}>
            <mesh position={[0, 0.15, 0]}>
              <boxGeometry args={[len, 0.3, 0.16]} />
              <meshStandardMaterial color={whitebox ? '#cbd5e1' : '#475569'} />
            </mesh>
            <mesh position={[0, f.height - 0.06, 0]}>
              <boxGeometry args={[len, 0.08, 0.08]} />
              <meshStandardMaterial color={whitebox ? '#94a3b8' : '#64748b'} metalness={0.5} />
            </mesh>
            <mesh position={[0, f.height / 2 + 0.1, 0]}>
              <boxGeometry args={[len, f.height - 0.3, 0.04]} />
              <meshStandardMaterial
                color={whitebox ? '#cbd5e1' : '#94a3b8'}
                transparent
                opacity={whitebox ? 0.45 : 0.28}
                metalness={0.6}
              />
            </mesh>
          </group>
        )
      })}

      {sceneData.proceduralItems.map((item) => (
        <ProceduralAssetGroup
          key={item.id}
          item={item}
          telemetry={item.equipmentId ? telemetryById[item.equipmentId] : undefined}
          selected={item.equipmentId !== null && item.equipmentId === selectedId}
          hasFocalUnit={hasFocalUnit}
          renderStyle={renderStyle}
          climate={climate}
          onSelect={onSelect}
        />
      ))}

      {!whitebox &&
        buildingPins.map((bp) => {
          const t = telemetryById[bp.id]
          const sev = t?.severity ?? 'normal'
          const sel = selectedId === bp.id
          return (
            <DistanceScaledPin
              key={bp.id}
              position={bp.pos}
              worldPosition={bp.pos}
              selected={sel}
              severity={sev}
              hasFocalUnit={hasFocalUnit}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onSelect(bp.id)
                }}
                className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold whitespace-nowrap border cursor-pointer shadow-lg ${
                  sev === 'alarm' || sev === 'critical'
                    ? 'bg-orange-950/95 text-orange-200 border-orange-400 animate-pulse'
                    : sev === 'warning'
                      ? 'bg-amber-950/95 text-amber-200 border-amber-400'
                      : sel
                        ? 'bg-sky-950/95 text-sky-200 border-sky-400'
                        : 'bg-slate-900/85 text-slate-200 border-slate-700 hover:border-sky-400'
                }`}
              >
                {bp.id}
              </button>
            </DistanceScaledPin>
          )
        })}

      {showPowerFlow && renderStyle === 'engineering' && (
        <PowerFlowOverlay telemetryById={telemetryById} />
      )}
      {showComplianceRulers && <ComplianceRulersOverlay />}

      <CameraRig
        waypoint={cameraWaypoint}
        cameraOverride={cameraOverride}
        controlsRef={controlsRef}
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        autoRotate={autoOrbit}
        autoRotateSpeed={0.55}
        maxPolarAngle={Math.PI / 2 - 0.04}
        minDistance={6}
        maxDistance={115}
      />
      </Canvas>
    </div>
  )
}
