import type {
  EquipmentId,
  EvaluatedPrimitiveMesh,
  ParsedFenceNode,
  ParsedPascalScene,
  ParsedProceduralItem,
  ParsedRoofSegment,
  ParsedWallNode,
  ParsedZoneNode,
} from './types'

const KNOWN_EQUIPMENT_IDS: readonly EquipmentId[] = [
  'BESS-A1',
  'BESS-A2',
  'BESS-A3',
  'BESS-A4',
  'BESS-B1',
  'BESS-B2',
  'BESS-B3',
  'BESS-B4',
  'PCS-TX-A1',
  'PCS-TX-A2',
  'PCS-TX-B1',
  'PCS-TX-B2',
  'GIS-35KV',
  'FIRE-PUMP',
]

type ExprValue = number | string | { op: string; args: ExprValue[] }

function evalExpr(expr: ExprValue, env: Record<string, number>): number {
  if (typeof expr === 'number') return expr
  if (typeof expr === 'string') return env[expr] ?? 0
  const vals = (expr.args ?? []).map((a) => evalExpr(a, env))
  switch (expr.op) {
    case 'add':
      return vals.reduce((acc, v) => acc + v, 0)
    case 'sub':
      return vals.length === 1 ? -vals[0] : (vals[0] ?? 0) - (vals[1] ?? 0)
    case 'mul':
      return vals.reduce((acc, v) => acc * v, 1)
    case 'div':
      return vals[1] ? (vals[0] ?? 0) / vals[1] : 0
    case 'mod':
      return vals[1] ? ((vals[0] ?? 0) % vals[1] + vals[1]) % vals[1] : 0
    case 'floor':
      return Math.floor(vals[0] ?? 0)
    case 'min':
      return Math.min(...vals)
    case 'max':
      return Math.max(...vals)
    default:
      return 0
  }
}

function matchEquipmentId(name: string | undefined): EquipmentId | null {
  if (!name) return null
  for (const id of KNOWN_EQUIPMENT_IDS) {
    if (name.startsWith(id)) return id
  }
  return null
}

function evaluateRecipe(
  recipe: Record<string, unknown>,
  overrideParams: Record<string, number>
): EvaluatedPrimitiveMesh[] {
  const paramsList = Array.isArray(recipe.parameters) ? recipe.parameters : []
  const baseEnv: Record<string, number> = {}
  for (const p of paramsList) {
    if (p && typeof p === 'object' && 'id' in p && 'default' in p) {
      const id = String((p as { id: unknown }).id)
      const def = Number((p as { default: unknown }).default)
      baseEnv[id] = overrideParams[id] ?? def
    }
  }

  const slotMap = new Map<string, { color: string; finish: 'metal' | 'glass' | 'wood' | 'matte' }>()
  const slotsList = Array.isArray(recipe.slots) ? recipe.slots : []
  for (const s of slotsList) {
    if (s && typeof s === 'object' && 'id' in s) {
      const rec = s as { id: string; color?: string; finish?: string }
      const finish =
        rec.finish === 'metal' || rec.finish === 'glass' || rec.finish === 'wood'
          ? rec.finish
          : 'matte'
      slotMap.set(rec.id, { color: rec.color ?? '#cbd5e1', finish })
    }
  }

  const meshes: EvaluatedPrimitiveMesh[] = []
  const parts = Array.isArray(recipe.parts) ? recipe.parts : []
  for (const part of parts) {
    if (!part || typeof part !== 'object') continue
    const partObj = part as {
      id: string
      count?: ExprValue
      shapes?: Array<Record<string, unknown>>
    }
    const count = Math.max(0, Math.min(64, Math.round(evalExpr(partObj.count ?? 1, baseEnv))))
    const shapes = Array.isArray(partObj.shapes) ? partObj.shapes : []
    for (let idx = 0; idx < count; idx++) {
      const env = { ...baseEnv, index: idx }
      for (const shape of shapes) {
        const primRaw = String(shape.primitive ?? 'box')
        const primitive: EvaluatedPrimitiveMesh['primitive'] =
          primRaw === 'roundedBox' || primRaw === 'cylinder' || primRaw === 'ellipsoid'
            ? primRaw
            : 'box'
        const slotId = String(shape.slot ?? '')
        const slotInfo = slotMap.get(slotId) ?? { color: '#cbd5e1', finish: 'matte' as const }
        const sizeArr = Array.isArray(shape.size) ? (shape.size as ExprValue[]) : [1, 1, 1]
        const posArr = Array.isArray(shape.position) ? (shape.position as ExprValue[]) : [0, 0, 0]
        const rotArr = Array.isArray(shape.rotation) ? (shape.rotation as ExprValue[]) : [0, 0, 0]

        meshes.push({
          key: `${partObj.id}_${idx}_${String(shape.id ?? 's')}`,
          primitive,
          color: slotInfo.color,
          finish: slotInfo.finish,
          size: [
            evalExpr(sizeArr[0] ?? 1, env),
            evalExpr(sizeArr[1] ?? 1, env),
            evalExpr(sizeArr[2] ?? 1, env),
          ],
          position: [
            evalExpr(posArr[0] ?? 0, env),
            evalExpr(posArr[1] ?? 0, env),
            evalExpr(posArr[2] ?? 0, env),
          ],
          rotation: [
            evalExpr(rotArr[0] ?? 0, env),
            evalExpr(rotArr[1] ?? 0, env),
            evalExpr(rotArr[2] ?? 0, env),
          ],
          isBeacon: slotId === 'beacon' || partObj.id === 'status_beacon',
        })
      }
    }
  }

  return meshes
}

export function parsePascalScene(raw: unknown): ParsedPascalScene {
  const root = (raw && typeof raw === 'object' ? raw : {}) as {
    nodes?: Record<string, Record<string, unknown>>
    materials?: Record<string, { properties?: { color?: string } }>
  }
  const nodes = root.nodes ?? {}
  const materials = root.materials ?? {}

  let sitePolygon: Array<[number, number]> = [
    [-30, -23],
    [30, -23],
    [30, 23],
    [-30, 23],
  ]

  const walls: ParsedWallNode[] = []
  const fences: ParsedFenceNode[] = []
  const zones: ParsedZoneNode[] = []
  const roofSegments: ParsedRoofSegment[] = []
  const proceduralItems: ParsedProceduralItem[] = []

  const openingsByWall = new Map<string, ParsedWallNode['openings']>()
  for (const node of Object.values(nodes)) {
    if (node.type === 'door' || node.type === 'window') {
      const wallId = String(node.wallId ?? node.parentId ?? '')
      const pos = Array.isArray(node.position) ? node.position : [0, 1, 0]
      const list = openingsByWall.get(wallId) ?? []
      list.push({
        id: String(node.id),
        kind: node.type === 'door' ? 'door' : 'window',
        alongM: Number(pos[0] ?? 0),
        centerY: Number(pos[1] ?? 1.2),
        width: Number(node.width ?? 1),
        height: Number(node.height ?? 1.5),
      })
      openingsByWall.set(wallId, list)
    }
  }

  for (const node of Object.values(nodes)) {
    const type = String(node.type ?? '')
    if (type === 'site') {
      const poly = node.polygon as { points?: Array<[number, number]> } | undefined
      if (Array.isArray(poly?.points) && poly.points.length >= 3) {
        sitePolygon = poly.points.map(([x, z]) => [Number(x), Number(z)])
      }
    } else if (type === 'wall') {
      const start = Array.isArray(node.start) ? node.start : [0, 0]
      const end = Array.isArray(node.end) ? node.end : [1, 0]
      const slots = (node.slots ?? {}) as Record<string, string>
      const matRef = slots.b ?? slots.a ?? ''
      const matId = matRef.startsWith('scene:') ? matRef.slice(6) : matRef
      const matColor = materials[matId]?.properties?.color ?? '#cbd5e1'
      const id = String(node.id)
      walls.push({
        id,
        start: [Number(start[0]), Number(start[1])],
        end: [Number(end[0]), Number(end[1])],
        height: Number(node.height ?? 3.8),
        thickness: Number(node.thickness ?? 0.25),
        color: matColor,
        openings: openingsByWall.get(id) ?? [],
      })
    } else if (type === 'fence') {
      const start = Array.isArray(node.start) ? node.start : [0, 0]
      const end = Array.isArray(node.end) ? node.end : [1, 0]
      fences.push({
        id: String(node.id),
        start: [Number(start[0]), Number(start[1])],
        end: [Number(end[0]), Number(end[1])],
        height: Number(node.height ?? 2.4),
        thickness: Number(node.thickness ?? 0.08),
      })
    } else if (type === 'zone') {
      const poly = Array.isArray(node.polygon) ? (node.polygon as Array<[number, number]>) : []
      const name = String(node.name ?? 'Zone')
      const isOutdoor = name.toLowerCase().includes('yard') || name.toLowerCase().includes('lane')
      zones.push({
        id: String(node.id),
        name,
        polygon: poly.map(([x, z]) => [Number(x), Number(z)]),
        color: String(node.color ?? (isOutdoor ? '#334155' : '#475569')),
        isOutdoor,
      })
    } else if (type === 'roof-segment') {
      const parentRoof = nodes[String(node.parentId ?? '')]
      const parentPos = Array.isArray(parentRoof?.position) ? parentRoof.position : [0, 3.8, 0]
      const localPos = Array.isArray(node.position) ? node.position : [0, 0, 0]
      const isFireRoom = Number(localPos[2] ?? 0) > 0
      roofSegments.push({
        id: String(node.id),
        worldPosition: [
          Number(parentPos[0] ?? 0) + Number(localPos[0] ?? 0),
          isFireRoom ? 3.65 : 4.25,
          Number(parentPos[2] ?? 0) + Number(localPos[2] ?? 0),
        ],
        width: Number(node.width ?? 8),
        depth: Number(node.depth ?? 8),
        elevationY: isFireRoom ? 3.65 : 4.25,
      })
    } else if (type === 'procedural-item') {
      const pos = Array.isArray(node.position) ? node.position : [0, 0, 0]
      const rot = Array.isArray(node.rotation) ? node.rotation : [0, 0, 0]
      const params =
        node.parameters && typeof node.parameters === 'object'
          ? (node.parameters as Record<string, number>)
          : {}
      const recipe =
        node.recipe && typeof node.recipe === 'object'
          ? (node.recipe as Record<string, unknown>)
          : {}
      const name = String(node.name ?? 'Item')
      proceduralItems.push({
        id: String(node.id),
        name,
        equipmentId: matchEquipmentId(name),
        position: [Number(pos[0] ?? 0), Number(pos[1] ?? 0), Number(pos[2] ?? 0)],
        rotation: [Number(rot[0] ?? 0), Number(rot[1] ?? 0), Number(rot[2] ?? 0)],
        meshes: evaluateRecipe(recipe, params),
      })
    }
  }

  return {
    nodeCount: Object.keys(nodes).length,
    sitePolygon,
    walls,
    fences,
    zones,
    roofSegments,
    proceduralItems,
  }
}
