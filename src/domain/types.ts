export type PortfolioTrackId = 'a' | 'b' | 'c'

export type EquipmentId =
  | 'BESS-A1'
  | 'BESS-A2'
  | 'BESS-A3'
  | 'BESS-A4'
  | 'BESS-B1'
  | 'BESS-B2'
  | 'BESS-B3'
  | 'BESS-B4'
  | 'PCS-TX-A1'
  | 'PCS-TX-A2'
  | 'PCS-TX-B1'
  | 'PCS-TX-B2'
  | 'GIS-35KV'
  | 'FIRE-PUMP'

export type EquipmentKind = 'bess_cabin' | 'pcs_skid' | 'gis_building' | 'fire_station'

export type OperationalSeverity = 'normal' | 'warning' | 'alarm' | 'critical'

export type FaultScenarioId =
  | 'NONE'
  | 'THERMAL_GRADIENT'
  | 'INSULATION_LOW'
  | 'THERMAL_RUNAWAY'

export type ClimatePresetId = 'desert' | 'rainyNight' | 'coastalDawn'

export type RenderStyleMode = 'engineering' | 'showroom' | 'whitebox'

export type CameraWaypointId =
  | 'overview'
  | 'zoneA'
  | 'cabinCloseup'
  | 'pcsSkid'
  | 'gisControl'
  | 'fireLane'

export interface EquipmentSpec {
  id: EquipmentId
  kind: EquipmentKind
  labelZh: string
  labelEn: string
  fireZone: 'ZONE-A' | 'ZONE-B' | 'SUBSTATION' | 'SAFETY'
  ratedCapacityLabel: string
  voltageClassLabel: string
  coolingTypeLabel: string
  position: [number, number, number]
  dimensions: [number, number, number]
  pairedPcsId?: EquipmentId
}

export interface EquipmentTelemetry {
  id: EquipmentId
  kind: EquipmentKind
  severity: OperationalSeverity
  socPct: number
  sohPct: number
  powerKw: number
  voltageV: number
  currentA: number
  maxCellTempC: number
  minCellTempC: number
  deltaTempC: number
  insulationKOhm: number
  insulationOhmPerVolt: number
  coolantInletC: number
  coolantDiffKPa: number
  h2Ppm: number
  coPpm: number
  dcContactorClosed: boolean
  acBreakerClosed: boolean
  fireAgentReleased: boolean
  activeAlarmCode: string | null
  activeAlarmTextZh: string | null
  activeAlarmTextEn: string | null
}

export interface ProtectionEvent {
  tOffsetMs: number
  actor: string
  actionZh: string
  actionEn: string
  standardRef: string
}

export interface SopChecklistItem {
  id: string
  code: string
  phase: 'auto_interlock' | 'operator_verify' | 'reset_gate'
  titleZh: string
  titleEn: string
  detailZh: string
  detailEn: string
  completed: boolean
  lockedReasonZh: string | null
  lockedReasonEn: string | null
}

export interface StationSnapshot {
  scenario: FaultScenarioId
  tick: number
  timestampIso: string
  totalActivePowerMw: number
  averageSocPct: number
  gridFrequencyHz: number
  busVoltageKv: number
  maxStationTempC: number
  maxStationH2Ppm: number
  minInsulationKOhm: number
  activeSeverity: OperationalSeverity
  affectedEquipmentId: EquipmentId | null
  telemetryById: Record<EquipmentId, EquipmentTelemetry>
  protectionTimeline: ProtectionEvent[]
  sopChecklist: SopChecklistItem[]
}

export interface ClearanceRule {
  id: string
  labelZh: string
  labelEn: string
  measuredM: number
  requiredMinM: number
  standardClause: string
  fromPoint: [number, number, number]
  toPoint: [number, number, number]
}

export interface StudioMediaAsset {
  id: string
  climate: ClimatePresetId
  titleZh: string
  titleEn: string
  subtitleZh: string
  subtitleEn: string
  prompt: string
  imageUrl: string
  videoUrl?: string
  sourceBadge: string
}

export interface EvaluatedPrimitiveMesh {
  key: string
  primitive: 'box' | 'roundedBox' | 'cylinder' | 'ellipsoid'
  color: string
  finish: 'metal' | 'glass' | 'wood' | 'matte'
  size: [number, number, number]
  position: [number, number, number]
  rotation: [number, number, number]
  isBeacon: boolean
}

export interface ParsedWallNode {
  id: string
  start: [number, number]
  end: [number, number]
  height: number
  thickness: number
  color: string
  openings: Array<{
    id: string
    kind: 'door' | 'window'
    alongM: number
    centerY: number
    width: number
    height: number
  }>
}

export interface ParsedFenceNode {
  id: string
  start: [number, number]
  end: [number, number]
  height: number
  thickness: number
}

export interface ParsedZoneNode {
  id: string
  name: string
  polygon: Array<[number, number]>
  color: string
  isOutdoor: boolean
}

export interface ParsedRoofSegment {
  id: string
  worldPosition: [number, number, number]
  width: number
  depth: number
  elevationY: number
}

export interface ParsedProceduralItem {
  id: string
  name: string
  equipmentId: EquipmentId | null
  position: [number, number, number]
  rotation: [number, number, number]
  meshes: EvaluatedPrimitiveMesh[]
}

export interface ParsedPascalScene {
  nodeCount: number
  sitePolygon: Array<[number, number]>
  walls: ParsedWallNode[]
  fences: ParsedFenceNode[]
  zones: ParsedZoneNode[]
  roofSegments: ParsedRoofSegment[]
  proceduralItems: ParsedProceduralItem[]
}
