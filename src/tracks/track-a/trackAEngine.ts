import {
  COMPLIANCE_CLEARANCE_RULES,
  EQUIPMENT_LIST,
} from '../../domain/stationData'
import { computeStationSnapshot } from '../../domain/telemetryEngine'
import type {
  CameraWaypointId,
  ClearanceRule,
  EquipmentId,
  EquipmentTelemetry,
  FaultScenarioId,
  OperationalSeverity,
  ProtectionEvent,
  SopChecklistItem,
  StationSnapshot,
} from '../../domain/types'

export type RightDrawerTab = 'protection_sop' | 'spatial_compliance'

export const HOLDOUT_REQUIRED_SEC = 1800

export const STATION_CAPACITY_SUMMARY = {
  ratedPowerMw: 50,
  ratedEnergyMwh: 100.0,
  twinBlockCount: 8,
  twinBlockEnergyMwh: 12.5,
  pcsSkidCount: 4,
  pcsSkidPowerMw: 12.5,
  fireZoneEnergyMwh: 50.0,
  fireZoneMaxMwhGb51048: 50.0,
  nominalDispatchMw: 46.8,
  fullLoadDischargeHours: 2.14,
  sldSubtitle: '8 × 12.50MWh Twin Blocks (100MWh · 2.14h) · 4 × 12.5MW PCS Skids',
  headerArchitectureSubtitle:
    '8 × 12.50MWh Twin Liquid-Cooled Blocks = 100.00MWh (50.00MWh/Zone ≤ GB 51048 50MWh · 2.14h @ 46.8MW)',
} as const

export interface ScenarioPresetMeta {
  id: FaultScenarioId
  badgeCode: string
  titleZh: string
  titleEn: string
  thresholdTag: string
  defaultSelectedId: EquipmentId
  defaultWaypoint: CameraWaypointId
  purgeButtonLabelZh: string
  purgeActionDetailZh: string
}

export interface GisBreakerStatus {
  qf01Closed: boolean
  qf01StateLabel: string
  qf02Closed: boolean
  qf02StateLabel: string
  gooseHealthy: boolean
  northFeederMw: number
  southFeederMw: number
}

export interface FireStationStatus {
  fk5112Released: boolean
  fk5112Label: string
  waterMistActive: boolean
  waterMistLabel: string
  manifoldPressureMPa: number
}

export interface ClearanceAuditRow extends ClearanceRule {
  marginM: number
  marginPct: number
  passed: boolean
  waypoint: CameraWaypointId
  focusEquipmentId: EquipmentId
  dxM: number
  dyM: number
  dzM: number
  euclideanM: number
  fromEntityZh: string
  toEntityZh: string
  clauseNoteZh: string
}

export interface ReplayStepSnapshot {
  scenario: FaultScenarioId
  stepIndex: number
  totalSteps: number
  tOffsetMs: number
  actor: string
  actionZh: string
  actionEn: string
  standardRef: string
  focusEquipmentId: EquipmentId
  cameraWaypoint: CameraWaypointId
  actingRelay: string
  breakerContactorStateZh: string
  breakerContactorStateEn: string
  qf01Closed: boolean
  qf02Closed: boolean
  dcContactorClosed: boolean
  fk5112Released: boolean
  stationActivePowerMw: number
  northFeederMw: number
  southFeederMw: number
}

export interface TrackAEvaluatedSnapshot extends StationSnapshot {
  minInsulationOhmPerVolt: number
  fieldPurgeActive: boolean
  holdoutElapsedSec: number
  holdoutRequiredSec: number
  holdoutComplete: boolean
  resetGateUnlocked: boolean
  allSopCompleted: boolean
  completedSopCount: number
  totalSopCount: number
  gisBreakers: GisBreakerStatus
  fireSystem: FireStationStatus
}

export interface TrackAState {
  scenario: FaultScenarioId
  tick: number
  isRunning: boolean
  fieldPurgeActive: boolean
  holdoutElapsedSec: number
  replayStepIndex: number | null
  completedSopIds: string[]
  selectedId: EquipmentId | null
  cameraWaypoint: CameraWaypointId
  showComplianceRulers: boolean
  showPowerFlow: boolean
  rightTab: RightDrawerTab
  activeClearanceRuleId: string | null
}

export type TrackAAction =
  | { type: 'INJECT_SCENARIO'; scenario: FaultScenarioId }
  | { type: 'SET_FIELD_PURGE'; active: boolean }
  | { type: 'TOGGLE_FIELD_PURGE' }
  | { type: 'FAST_FORWARD_HOLDOUT' }
  | { type: 'SELECT_REPLAY_STEP'; index: number | null }
  | { type: 'TOGGLE_SOP_ITEM'; itemId: string; enforceHoldout?: boolean }
  | { type: 'TICK' }
  | { type: 'TOGGLE_CLOCK' }
  | { type: 'SELECT_EQUIPMENT'; id: EquipmentId | null; flyCamera?: boolean }
  | { type: 'SET_WAYPOINT'; waypoint: CameraWaypointId }
  | { type: 'TOGGLE_COMPLIANCE_RULERS' }
  | { type: 'TOGGLE_POWER_FLOW' }
  | { type: 'SET_RIGHT_TAB'; tab: RightDrawerTab }
  | { type: 'INSPECT_CLEARANCE_RULE'; ruleId: string }

export const SCENARIO_PRESETS: Record<FaultScenarioId, ScenarioPresetMeta> = {
  NONE: {
    id: 'NONE',
    badgeCode: 'NOMINAL · 46.8MW · 2.14h',
    titleZh: '正常额定调峰运行',
    titleEn: 'Normal 46.8MW Peak-Shaving (100.00MWh · 2.14h)',
    thresholdTag: '8×12.50MWh=100.00MWh · ΔT ≤ 2.5°C · R_iso > 840 kΩ',
    defaultSelectedId: 'GIS-35KV',
    defaultWaypoint: 'overview',
    purgeButtonLabelZh: '系统工况正常',
    purgeActionDetailZh:
      '全站 8 × 12.50MWh 双舱液冷组块 (100.00MWh · 2.14h @ 46.8MW) 与 4 × 12.5MW PCS 撬并网调峰，单分区 50.00MWh 满足 GB 51048 ≤ 50MWh。',
  },
  THERMAL_GRADIENT: {
    id: 'THERMAL_GRADIENT',
    badgeCode: 'ALM-TMS-204',
    titleZh: 'BESS-A3 液冷低压差温差越限',
    titleEn: 'BESS-A3 Coolant Low ΔP · 50% Auto-Derate',
    thresholdTag: 'ΔP 62 kPa · ΔT = 9.4°C > 8.0°C · 50% Derate',
    defaultSelectedId: 'BESS-A3',
    defaultWaypoint: 'zoneA',
    purgeButtonLabelZh: '模拟现场滤网排气与压差恢复 (Simulate Field Purge & Fault Clearance)',
    purgeActionDetailZh:
      '执行 Y 型滤网清洗排气，使液冷压差恢复至 116 kPa、簇温差 ΔT 回落至 2.1°C (< 2.5°C)。',
  },
  INSULATION_LOW: {
    id: 'INSULATION_LOW',
    badgeCode: 'ALM-IMD-412',
    titleZh: 'BESS-B2 直流正母排接地隔离',
    titleEn: 'BESS-B2 DC+ Earth Fault · Contactor Isolation',
    thresholdTag: '68 kΩ / 51.1 Ω/V < 75 Ω/V · KM1/KM2 Open',
    defaultSelectedId: 'BESS-B2',
    defaultWaypoint: 'fireLane',
    purgeButtonLabelZh: '模拟现场除湿消缺与摇测复归 (Simulate Field Purge & Fault Clearance)',
    purgeActionDetailZh:
      '消除汇流排凝露并分段兆欧表摇测，使直流对地绝缘恢复至 720 kΩ (> 650 kΩ / ≥ 100 Ω/V)。',
  },
  THERMAL_RUNAWAY: {
    id: 'THERMAL_RUNAWAY',
    badgeCode: 'CRIT-TR-999',
    titleZh: 'BESS-A2 电芯热失控三级联跳',
    titleEn: 'BESS-A2 Cell #184 Runaway · 3-Tier Trip + FK-5-1-12',
    thresholdTag: '138.6°C + H2 340 ppm + CO 410 ppm · QF01 Lockout',
    defaultSelectedId: 'BESS-A2',
    defaultWaypoint: 'cabinCloseup',
    purgeButtonLabelZh: '模拟 ATEX 防爆负压排风与降温清障 (Simulate Field Purge & Fault Clearance)',
    purgeActionDetailZh:
      '启动 ATEX 防爆负压抽排与细水雾持续降温，使 H2 < 25 ppm (18 ppm)、T_max < 45°C (34.2°C)、ΔT < 2.5°C、绝缘 > 650 kΩ，并持续满 30 分钟观察期。',
  },
}

export const SCENARIO_ORDER: FaultScenarioId[] = [
  'NONE',
  'THERMAL_GRADIENT',
  'INSULATION_LOW',
  'THERMAL_RUNAWAY',
]

export const EQUIPMENT_WAYPOINT_MAP: Record<EquipmentId, CameraWaypointId> = {
  'BESS-A1': 'zoneA',
  'BESS-A2': 'cabinCloseup',
  'BESS-A3': 'zoneA',
  'BESS-A4': 'zoneA',
  'BESS-B1': 'fireLane',
  'BESS-B2': 'fireLane',
  'BESS-B3': 'overview',
  'BESS-B4': 'overview',
  'PCS-TX-A1': 'pcsSkid',
  'PCS-TX-A2': 'pcsSkid',
  'PCS-TX-B1': 'overview',
  'PCS-TX-B2': 'overview',
  'GIS-35KV': 'gisControl',
  'FIRE-PUMP': 'gisControl',
}

interface ClearanceProvenanceMeta {
  waypoint: CameraWaypointId
  focusEquipmentId: EquipmentId
  fromEntityZh: string
  toEntityZh: string
  clauseNoteZh: string
}

const CLEARANCE_PROVENANCE_MAP: Record<string, ClearanceProvenanceMeta> = {
  'cabin-end-to-end': {
    waypoint: 'cabinCloseup',
    focusEquipmentId: 'BESS-A2',
    fromEntityZh: 'BESS-A1 东侧防爆端壁',
    toEntityZh: 'BESS-A2 西侧防爆端壁',
    clauseNoteZh:
      'GB 51048 §5.2.3 与 NFPA 855 §9.4.2 要求相邻双舱液冷电池组块端向防火与检修通道净距 ≥ 4.0m，阻断热辐射与泄爆射流耦合。',
  },
  'cabin-side-to-side': {
    waypoint: 'zoneA',
    focusEquipmentId: 'BESS-A4',
    fromEntityZh: 'BESS-A2 南侧长边外壁',
    toEntityZh: 'BESS-A4 北侧长边外壁',
    clauseNoteZh:
      'GB 51048 §5.2.3 与 NFPA 68 泄爆规范要求舱体长边维护与顶盖泄爆安全缓冲净距 ≥ 3.0m，保障双开舱门检修与边界喷淋覆盖。',
  },
  'fire-zone-break': {
    waypoint: 'fireLane',
    focusEquipmentId: 'BESS-B1',
    fromEntityZh: 'Zone A 南界防火墙外缘 (4 × 12.50MWh = 50.00MWh)',
    toEntityZh: 'Zone B 北界防火墙外缘 (4 × 12.50MWh = 50.00MWh)',
    clauseNoteZh:
      'GB 51048 §6.2.1 强制规定单一防火分区额定能量 ≤ 50MWh（本站 Zone A / Zone B 各 50.00MWh），无防火墙隔离时分区净距须 ≥ 6.0m。',
  },
  'cabin-to-tx': {
    waypoint: 'pcsSkid',
    focusEquipmentId: 'PCS-TX-A1',
    fromEntityZh: 'BESS-A2 东侧高压引出端壁',
    toEntityZh: 'PCS-TX-A1 35kV 油浸升压变本体西缘',
    clauseNoteZh:
      'GB 51048 §5.2.4 与 IEEE C57.91 要求锂电储能舱与 35kV 油浸式升压变压器之间防火净距 ≥ 6.0m，防止变压器油火与电池热失控互窜。',
  },
  'ring-fire-lane': {
    waypoint: 'gisControl',
    focusEquipmentId: 'GIS-35KV',
    fromEntityZh: '站区西侧围栏内缘路牙',
    toEntityZh: 'GIS-35KV 开关站及环形车道路面东缘',
    clauseNoteZh:
      'GB 50016 §7.1.8 规定重型泡沫/细水雾消防车环形通行车道净宽及转弯净空须 ≥ 4.0m，实测 4.50m 满足双向应急会车支撑。',
  },
}

export interface FeederTopologyBranch {
  feederId: 'QF01' | 'QF02'
  feederTitleZh: string
  fireZoneLabel: string
  branches: Array<{
    pcsId: EquipmentId
    cabinIds: [EquipmentId, EquipmentId]
  }>
}

export const SLD_FEEDER_TOPOLOGY: FeederTopologyBranch[] = [
  {
    feederId: 'QF01',
    feederTitleZh: '35kV 北一馈线 QF01 (Zone A · 4×12.50MWh = 50.00MWh)',
    fireZoneLabel: 'ZONE-A',
    branches: [
      { pcsId: 'PCS-TX-A1', cabinIds: ['BESS-A1', 'BESS-A2'] },
      { pcsId: 'PCS-TX-A2', cabinIds: ['BESS-A3', 'BESS-A4'] },
    ],
  },
  {
    feederId: 'QF02',
    feederTitleZh: '35kV 南二馈线 QF02 (Zone B · 4×12.50MWh = 50.00MWh)',
    fireZoneLabel: 'ZONE-B',
    branches: [
      { pcsId: 'PCS-TX-B1', cabinIds: ['BESS-B1', 'BESS-B2'] },
      { pcsId: 'PCS-TX-B2', cabinIds: ['BESS-B3', 'BESS-B4'] },
    ],
  },
]

const SEVERITY_RANK: Record<OperationalSeverity, number> = {
  normal: 0,
  warning: 1,
  alarm: 2,
  critical: 3,
}

const RESET_GATE_IDS = new Set(['tg-3', 'ins-3', 'tr-4'])

export function formatHoldoutMmSs(seconds: number): string {
  const clamped = Math.max(0, Math.min(HOLDOUT_REQUIRED_SEC, Math.floor(seconds)))
  const mm = String(Math.floor(clamped / 60)).padStart(2, '0')
  const ss = String(clamped % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

export function createInitialTrackAState(): TrackAState {
  return {
    scenario: 'NONE',
    tick: 0,
    isRunning: true,
    fieldPurgeActive: false,
    holdoutElapsedSec: 0,
    replayStepIndex: null,
    completedSopIds: [],
    selectedId: 'BESS-A1',
    cameraWaypoint: 'overview',
    showComplianceRulers: false,
    showPowerFlow: true,
    rightTab: 'protection_sop',
    activeClearanceRuleId: null,
  }
}

export function getClearanceAuditRows(): ClearanceAuditRow[] {
  return COMPLIANCE_CLEARANCE_RULES.map((rule) => {
    const dxM = +(rule.toPoint[0] - rule.fromPoint[0]).toFixed(2)
    const dyM = +(rule.toPoint[1] - rule.fromPoint[1]).toFixed(2)
    const dzM = +(rule.toPoint[2] - rule.fromPoint[2]).toFixed(2)
    const euclideanM = +Math.hypot(dxM, dyM, dzM).toFixed(2)
    const marginM = +(rule.measuredM - rule.requiredMinM).toFixed(2)
    const marginPct = +((marginM / rule.requiredMinM) * 100).toFixed(1)
    const meta = CLEARANCE_PROVENANCE_MAP[rule.id] ?? {
      waypoint: 'overview' as CameraWaypointId,
      focusEquipmentId: 'GIS-35KV' as EquipmentId,
      fromEntityZh: 'BIM 起点测点 P1',
      toEntityZh: 'BIM 终点测点 P2',
      clauseNoteZh: '满足 GB 51048 与 NFPA 855 电化学储能电站防火间距下限要求。',
    }
    return {
      ...rule,
      marginM,
      marginPct,
      passed: rule.measuredM >= rule.requiredMinM,
      waypoint: meta.waypoint,
      focusEquipmentId: meta.focusEquipmentId,
      dxM,
      dyM,
      dzM,
      euclideanM,
      fromEntityZh: meta.fromEntityZh,
      toEntityZh: meta.toEntityZh,
      clauseNoteZh: meta.clauseNoteZh,
    }
  })
}

interface ReplayStepEngineeringSpec {
  focusEquipmentId: EquipmentId
  actingRelay: string
  breakerContactorStateZh: string
  breakerContactorStateEn: string
  qf01Closed: boolean
  qf02Closed: boolean
  dcContactorClosed: boolean
  fk5112Released: boolean
  stationActivePowerMw: number
  northFeederMw: number
  southFeederMw: number
}

const REPLAY_SPECS_BY_SCENARIO: Record<
  Exclude<FaultScenarioId, 'NONE'>,
  ReplayStepEngineeringSpec[]
> = {
  THERMAL_GRADIENT: [
    {
      focusEquipmentId: 'BESS-A3',
      actingRelay: 'BMS-A3 Cluster #29 Thermal ΔT Comparator (9.4°C > 8.0°C)',
      breakerContactorStateZh: 'QF01/QF02 合闸 · BESS-A3 KM1/KM2 合闸 · 额定满功率 46.80MW',
      breakerContactorStateEn: 'QF01/QF02 CLOSED · BESS-A3 KM1/KM2 CLOSED · Nominal 46.80MW',
      qf01Closed: true,
      qf02Closed: true,
      dcContactorClosed: true,
      fk5112Released: false,
      stationActivePowerMw: 46.8,
      northFeederMw: 23.4,
      southFeederMw: 23.4,
    },
    {
      focusEquipmentId: 'BESS-A3',
      actingRelay: 'TMS-A3 Glycol Chiller PID Boost Controller (100% PWM)',
      breakerContactorStateZh: 'QF01/QF02 合闸 · 乙二醇循环泵 100% 满占空比增压 · 旁通电子膨胀阀全开',
      breakerContactorStateEn: 'QF01/QF02 CLOSED · Glycol Pump 100% PWM · Bypass EEV 100% Open',
      qf01Closed: true,
      qf02Closed: true,
      dcContactorClosed: true,
      fk5112Released: false,
      stationActivePowerMw: 46.8,
      northFeederMw: 23.4,
      southFeederMw: 23.4,
    },
    {
      focusEquipmentId: 'PCS-TX-A2',
      actingRelay: 'EMS IEC 61850 GGIO Active Power Limiter (50% Derate)',
      breakerContactorStateZh: 'BESS-A3 限功率至 1.45MW · PCS-TX-A2 降载 7.30MW · 全站有功 42.40MW',
      breakerContactorStateEn: 'BESS-A3 Derated to 1.45MW · PCS-TX-A2 at 7.30MW · Station 42.40MW',
      qf01Closed: true,
      qf02Closed: true,
      dcContactorClosed: true,
      fk5112Released: false,
      stationActivePowerMw: 42.4,
      northFeederMw: 19.0,
      southFeederMw: 23.4,
    },
  ],
  INSULATION_LOW: [
    {
      focusEquipmentId: 'BESS-B2',
      actingRelay: 'IMD-B2 Bender ISO1685 Level-2 Trip Pickup (68 kΩ / 51.1 Ω/V)',
      breakerContactorStateZh: 'QF02 合闸 · BESS-B2 直流正母排接地检出 (跳闸出口准备 · 46.80MW)',
      breakerContactorStateEn: 'QF02 CLOSED · BESS-B2 DC+ Earth Fault Pickup (Pre-Trip · 46.80MW)',
      qf01Closed: true,
      qf02Closed: true,
      dcContactorClosed: true,
      fk5112Released: false,
      stationActivePowerMw: 46.8,
      northFeederMw: 23.4,
      southFeederMw: 23.4,
    },
    {
      focusEquipmentId: 'PCS-TX-B1',
      actingRelay: 'PCS-TX-B1 GOOSE Fast IGBT Gate Blocker (<10ms Soft Stop)',
      breakerContactorStateZh: 'PCS-TX-B1 二支路 IGBT 闭锁零电流停机 (半载 5.85MW) · 全站 40.95MW',
      breakerContactorStateEn: 'PCS-TX-B1 Branch-2 IGBT Blocked (Half-Load 5.85MW) · Station 40.95MW',
      qf01Closed: true,
      qf02Closed: true,
      dcContactorClosed: true,
      fk5112Released: false,
      stationActivePowerMw: 40.95,
      northFeederMw: 23.4,
      southFeederMw: 17.55,
    },
    {
      focusEquipmentId: 'BESS-B2',
      actingRelay: 'BMS-B2 High-Voltage Box KM1/KM2 Trip & Hardware Lockout',
      breakerContactorStateZh: 'BESS-B2 直流接触器 KM1/KM2 分断闭锁 · QF02 维持其余 7 组块 40.95MW',
      breakerContactorStateEn: 'BESS-B2 DC Contactors KM1/KM2 OPEN (LOCKED) · 7 Blocks Sustaining 40.95MW',
      qf01Closed: true,
      qf02Closed: true,
      dcContactorClosed: false,
      fk5112Released: false,
      stationActivePowerMw: 40.95,
      northFeederMw: 23.4,
      southFeederMw: 17.55,
    },
  ],
  THERMAL_RUNAWAY: [
    {
      focusEquipmentId: 'BESS-A2',
      actingRelay: 'BMS-A2 Multi-Sensor Voting IED (Cell #184 138.6°C + H2 340ppm + CO 410ppm)',
      breakerContactorStateZh: 'QF01/QF02 合闸 · BESS-A2 KM1-KM12 合闸 (复合热失控判据触发跳闸令)',
      breakerContactorStateEn: 'QF01/QF02 CLOSED · BESS-A2 KM1-KM12 CLOSED (Runaway Voting Trip Pickup)',
      qf01Closed: true,
      qf02Closed: true,
      dcContactorClosed: true,
      fk5112Released: false,
      stationActivePowerMw: 46.8,
      northFeederMw: 23.4,
      southFeederMw: 23.4,
    },
    {
      focusEquipmentId: 'PCS-TX-A1',
      actingRelay: 'BMS-A2 12-Cluster HVDC Contactor & Pyro-Disconnect Trip Coil',
      breakerContactorStateZh: 'BESS-A2 12簇直流接触器分断 · PCS-TX-A1 单支路半载 5.85MW · 全站 40.95MW',
      breakerContactorStateEn: 'BESS-A2 12-Cluster HVDC Contactors OPEN · PCS-TX-A1 Half-Load · Station 40.95MW',
      qf01Closed: true,
      qf02Closed: true,
      dcContactorClosed: false,
      fk5112Released: false,
      stationActivePowerMw: 40.95,
      northFeederMw: 17.55,
      southFeederMw: 23.4,
    },
    {
      focusEquipmentId: 'GIS-35KV',
      actingRelay: 'GIS-35KV QF01 IEEE C37.2 86-Lockout Relay (IEC 61850 GOOSE Inter-Trip)',
      breakerContactorStateZh: '35kV 北一馈线 QF01 86闭锁分闸 (Zone A 0.00MW) · 南区 QF02 维持 23.40MW',
      breakerContactorStateEn: '35kV Feeder QF01 OPEN (86-LOCKOUT · Zone A 0.00MW) · South QF02 Sustaining 23.40MW',
      qf01Closed: false,
      qf02Closed: true,
      dcContactorClosed: false,
      fk5112Released: false,
      stationActivePowerMw: 23.4,
      northFeederMw: 0,
      southFeederMw: 23.4,
    },
    {
      focusEquipmentId: 'BESS-A2',
      actingRelay: 'BESS-A2 HVAC Shunt-Trip & Motorized Fire Damper Interlock',
      breakerContactorStateZh: 'QF01 86闭锁分闸 · BESS-A2 液冷与新风断电 · 电动防火风阀全闭锁死氧气补给',
      breakerContactorStateEn: 'QF01 86-LOCKOUT · BESS-A2 HVAC Power Cut · Motorized Fire Dampers SEALED',
      qf01Closed: false,
      qf02Closed: true,
      dcContactorClosed: false,
      fk5112Released: false,
      stationActivePowerMw: 23.4,
      northFeederMw: 0,
      southFeederMw: 23.4,
    },
    {
      focusEquipmentId: 'FIRE-PUMP',
      actingRelay: 'FIRE-PUMP 24VDC Solenoid Manifold Actuator (FK-5-1-12 + 12.2MPa Water Mist)',
      breakerContactorStateZh: 'QF01 86闭锁 · BESS-A2 全氟己酮 FK-5-1-12 洁净气体喷放 + 12.2MPa 细水雾持续降温',
      breakerContactorStateEn: 'QF01 86-LOCKOUT · FK-5-1-12 Clean Agent DISCHARGED into BESS-A2 + 12.2MPa Water Mist',
      qf01Closed: false,
      qf02Closed: true,
      dcContactorClosed: false,
      fk5112Released: true,
      stationActivePowerMw: 23.4,
      northFeederMw: 0,
      southFeederMw: 23.4,
    },
  ],
}

export function deriveReplayStepSnapshot(
  scenario: FaultScenarioId,
  stepIndex: number
): ReplayStepSnapshot | null {
  if (scenario === 'NONE' || !Number.isInteger(stepIndex) || stepIndex < 0) {
    return null
  }
  const baseTimeline: ProtectionEvent[] = computeStationSnapshot(scenario, 0).protectionTimeline
  const specs = REPLAY_SPECS_BY_SCENARIO[scenario]
  if (stepIndex >= baseTimeline.length || stepIndex >= specs.length) {
    return null
  }
  const ev = baseTimeline[stepIndex]
  const spec = specs[stepIndex]
  return {
    scenario,
    stepIndex,
    totalSteps: baseTimeline.length,
    tOffsetMs: ev.tOffsetMs,
    actor: ev.actor,
    actionZh: ev.actionZh,
    actionEn: ev.actionEn,
    standardRef: ev.standardRef,
    focusEquipmentId: spec.focusEquipmentId,
    cameraWaypoint: EQUIPMENT_WAYPOINT_MAP[spec.focusEquipmentId],
    actingRelay: spec.actingRelay,
    breakerContactorStateZh: spec.breakerContactorStateZh,
    breakerContactorStateEn: spec.breakerContactorStateEn,
    qf01Closed: spec.qf01Closed,
    qf02Closed: spec.qf02Closed,
    dcContactorClosed: spec.dcContactorClosed,
    fk5112Released: spec.fk5112Released,
    stationActivePowerMw: spec.stationActivePowerMw,
    northFeederMw: spec.northFeederMw,
    southFeederMw: spec.southFeederMw,
  }
}

function rebuildSopWithTelemetry(
  baseChecklist: SopChecklistItem[],
  scenario: FaultScenarioId,
  completedSet: ReadonlySet<string>,
  telemetryById: Record<EquipmentId, EquipmentTelemetry>,
  fieldPurgeActive: boolean,
  holdoutElapsedSec: number
): SopChecklistItem[] {
  return baseChecklist.map((item) => {
    if (item.phase !== 'reset_gate') {
      return {
        ...item,
        completed: item.phase === 'auto_interlock' ? true : completedSet.has(item.id),
      }
    }

    if (scenario === 'THERMAL_GRADIENT') {
      const a3 = telemetryById['BESS-A3']
      const canRestore = a3.deltaTempC < 5.0
      return {
        ...item,
        completed: canRestore && completedSet.has(item.id),
        lockedReasonZh: canRestore
          ? null
          : `闭锁中：当前温差 ${a3.deltaTempC.toFixed(1)}°C ≥ 5.0°C 安全复归线`,
        lockedReasonEn: canRestore
          ? null
          : `Interlock active: ΔT ${a3.deltaTempC.toFixed(1)}°C ≥ 5.0°C reset limit`,
      }
    }

    if (scenario === 'INSULATION_LOW') {
      const b2 = telemetryById['BESS-B2']
      const safeToClose = b2.insulationOhmPerVolt >= 100
      return {
        ...item,
        completed: safeToClose && completedSet.has(item.id),
        lockedReasonZh: safeToClose
          ? null
          : `硬件防误闭锁：当前绝缘 ${b2.insulationKOhm.toFixed(0)} kΩ (${b2.insulationOhmPerVolt.toFixed(1)} Ω/V < 100 Ω/V)`,
        lockedReasonEn: safeToClose
          ? null
          : `Hardware Lockout: ${b2.insulationKOhm.toFixed(0)} kΩ (${b2.insulationOhmPerVolt.toFixed(1)} Ω/V < 100 Ω/V)`,
      }
    }

    const a2 = telemetryById['BESS-A2']
    const safeReentry = a2.h2Ppm < 50 && a2.coPpm < 35 && a2.maxCellTempC < 45
    if (!safeReentry) {
      return {
        ...item,
        completed: false,
        lockedReasonZh: `安全死锁：H2 = ${a2.h2Ppm.toFixed(0)} ppm (限值 <50 ppm)，T_max = ${a2.maxCellTempC.toFixed(1)}°C — 严禁开舱或合闸`,
        lockedReasonEn: `Safety Lockout: H2 = ${a2.h2Ppm.toFixed(0)} ppm (limit <50), T_max = ${a2.maxCellTempC.toFixed(1)}°C — DO NOT OPEN OR RE-ENERGIZE`,
      }
    }

    if (fieldPurgeActive && holdoutElapsedSec < HOLDOUT_REQUIRED_SEC) {
      const elapsedLabel = formatHoldoutMmSs(holdoutElapsedSec)
      const remainLabel = formatHoldoutMmSs(HOLDOUT_REQUIRED_SEC - holdoutElapsedSec)
      return {
        ...item,
        completed: false,
        lockedReasonZh: `观察期计时中：已持续达标 ${elapsedLabel} / 30:00 (H2=${a2.h2Ppm.toFixed(0)}ppm, T_max=${a2.maxCellTempC.toFixed(1)}°C)，满 30 分钟方可解锁`,
        lockedReasonEn: `Holdout timer active: sustained ${elapsedLabel} / 30:00 (${remainLabel} remaining; H2=${a2.h2Ppm.toFixed(0)}ppm, T_max=${a2.maxCellTempC.toFixed(1)}°C) — 30 min required`,
      }
    }

    return {
      ...item,
      completed: completedSet.has(item.id),
      lockedReasonZh: null,
      lockedReasonEn: null,
    }
  })
}

export function evaluateTrackASnapshot(params: {
  scenario: FaultScenarioId
  tick: number
  completedSopIds: Iterable<string>
  fieldPurgeActive: boolean
  holdoutElapsedSec?: number
}): TrackAEvaluatedSnapshot {
  const completedSet = new Set(params.completedSopIds)
  const base = computeStationSnapshot(params.scenario, params.tick, completedSet)
  const purge = params.fieldPurgeActive && params.scenario !== 'NONE'
  const effectiveHoldoutSec = Math.max(
    0,
    Math.min(HOLDOUT_REQUIRED_SEC, Math.floor(params.holdoutElapsedSec ?? HOLDOUT_REQUIRED_SEC))
  )
  const holdoutComplete = effectiveHoldoutSec >= HOLDOUT_REQUIRED_SEC

  const telemetryById = {} as Record<EquipmentId, EquipmentTelemetry>
  for (const spec of EQUIPMENT_LIST) {
    telemetryById[spec.id] = { ...base.telemetryById[spec.id] }
  }

  if (purge) {
    if (params.scenario === 'THERMAL_GRADIENT') {
      const a3 = telemetryById['BESS-A3']
      const pcsA2 = telemetryById['PCS-TX-A2']
      const released = completedSet.has('tg-3')
      const restoredPowerKw = released ? 5850 : 1450
      telemetryById['BESS-A3'] = {
        ...a3,
        severity: released ? 'normal' : 'warning',
        powerKw: restoredPowerKw,
        currentA: +(restoredPowerKw * 1000 / a3.voltageV).toFixed(1),
        maxCellTempC: 30.2,
        minCellTempC: 28.1,
        deltaTempC: 2.1,
        coolantInletC: 20.8,
        coolantDiffKPa: 116,
        activeAlarmCode: released ? null : 'CLR-TMS-204',
        activeAlarmTextZh: released
          ? null
          : '滤网排气完成：压差恢复 116 kPa，温差 ΔT = 2.1°C (<2.5°C)，可执行 SOP-TMS-03 解除降额',
        activeAlarmTextEn: released
          ? null
          : 'Strainer bled: ΔP 116 kPa, ΔT = 2.1°C (<2.5°C); permissive ready for SOP-TMS-03',
      }
      if (released) {
        telemetryById['PCS-TX-A2'] = {
          ...pcsA2,
          powerKw: 11700,
          currentA: +(11700 * 1000 / pcsA2.voltageV).toFixed(1),
        }
      }
    } else if (params.scenario === 'INSULATION_LOW') {
      const b2 = telemetryById['BESS-B2']
      const pcsB1 = telemetryById['PCS-TX-B1']
      const reclosed = completedSet.has('ins-3')
      const newInsKOhm = 720
      const newOhmPerV = +(newInsKOhm * 1000 / b2.voltageV).toFixed(1)
      const restoredPowerKw = reclosed ? 5850 : 0
      telemetryById['BESS-B2'] = {
        ...b2,
        severity: reclosed ? 'normal' : 'warning',
        powerKw: restoredPowerKw,
        currentA: reclosed ? +(restoredPowerKw * 1000 / b2.voltageV).toFixed(1) : 0,
        insulationKOhm: newInsKOhm,
        insulationOhmPerVolt: newOhmPerV,
        dcContactorClosed: reclosed,
        activeAlarmCode: reclosed ? null : 'CLR-IMD-412',
        activeAlarmTextZh: reclosed
          ? null
          : `现场除湿摇测合格：绝缘 ${newInsKOhm} kΩ (${newOhmPerV} Ω/V ≥ 100 Ω/V)，允许执行 SOP-IMD-03 合闸`,
        activeAlarmTextEn: reclosed
          ? null
          : `Megger verified ${newInsKOhm} kΩ (${newOhmPerV} Ω/V ≥ 100 Ω/V); contactor re-close gate unlocked`,
      }
      if (reclosed) {
        telemetryById['PCS-TX-B1'] = {
          ...pcsB1,
          severity: 'normal',
          powerKw: 11700,
          currentA: +(11700 * 1000 / pcsB1.voltageV).toFixed(1),
          activeAlarmCode: null,
          activeAlarmTextZh: null,
          activeAlarmTextEn: null,
        }
      }
    } else if (params.scenario === 'THERMAL_RUNAWAY') {
      const a2 = telemetryById['BESS-A2']
      const gateSigned = holdoutComplete && completedSet.has('tr-4')
      const newInsKOhm = 685
      const newOhmPerV = +(newInsKOhm * 1000 / a2.voltageV).toFixed(1)
      telemetryById['BESS-A2'] = {
        ...a2,
        severity: gateSigned ? 'warning' : 'alarm',
        maxCellTempC: 34.2,
        minCellTempC: 31.9,
        deltaTempC: 2.3,
        insulationKOhm: newInsKOhm,
        insulationOhmPerVolt: newOhmPerV,
        h2Ppm: 18,
        coPpm: 11,
        activeAlarmCode: 'CLR-TR-ATEX',
        activeAlarmTextZh: holdoutComplete
          ? 'ATEX 负压抽排达标满 30 分钟：H2 = 18 ppm (<25 ppm)，CO = 11 ppm，T_max = 34.2°C (<45°C)，进场解锁条件满足'
          : `ATEX 负压抽排达标观察中 (${formatHoldoutMmSs(effectiveHoldoutSec)} / 30:00)：H2 = 18 ppm (<25 ppm)，T_max = 34.2°C (<45°C)`,
        activeAlarmTextEn: holdoutComplete
          ? 'ATEX purge sustained 30:00: H2 = 18 ppm (<25), CO = 11 ppm, T_max = 34.2°C (<45°C); re-entry gate unlocked'
          : `ATEX purge holdout (${formatHoldoutMmSs(effectiveHoldoutSec)} / 30:00): H2 = 18 ppm (<25), T_max = 34.2°C (<45°C)`,
      }
    }
  }

  let totalPowerKw = 0
  let socSum = 0
  let cabinCount = 0
  let maxStationTempC = 0
  let maxStationH2Ppm = 0
  let minInsulationKOhm = Number.POSITIVE_INFINITY
  let minInsulationOhmPerVolt = Number.POSITIVE_INFINITY
  let activeSeverity: OperationalSeverity = 'normal'
  let northPowerKw = 0
  let southPowerKw = 0

  for (const spec of EQUIPMENT_LIST) {
    const t = telemetryById[spec.id]
    if (SEVERITY_RANK[t.severity] > SEVERITY_RANK[activeSeverity]) {
      activeSeverity = t.severity
    }
    if (spec.kind === 'bess_cabin') {
      totalPowerKw += t.powerKw
      socSum += t.socPct
      cabinCount++
      maxStationTempC = Math.max(maxStationTempC, t.maxCellTempC)
      maxStationH2Ppm = Math.max(maxStationH2Ppm, t.h2Ppm)
      minInsulationKOhm = Math.min(minInsulationKOhm, t.insulationKOhm)
      minInsulationOhmPerVolt = Math.min(minInsulationOhmPerVolt, t.insulationOhmPerVolt)
      if (spec.fireZone === 'ZONE-A') northPowerKw += t.powerKw
      if (spec.fireZone === 'ZONE-B') southPowerKw += t.powerKw
    }
  }

  const sopChecklist = rebuildSopWithTelemetry(
    base.sopChecklist,
    params.scenario,
    completedSet,
    telemetryById,
    purge,
    effectiveHoldoutSec
  )

  const resetGates = sopChecklist.filter((item) => item.phase === 'reset_gate')
  const resetGateUnlocked =
    resetGates.length === 0 || resetGates.every((item) => item.lockedReasonZh === null)
  const completedSopCount = sopChecklist.filter((item) => item.completed).length
  const totalSopCount = sopChecklist.length
  const allSopCompleted = totalSopCount > 0 && completedSopCount === totalSopCount

  const qf01Tripped = params.scenario === 'THERMAL_RUNAWAY'
  const gisBreakers: GisBreakerStatus = {
    qf01Closed: !qf01Tripped,
    qf01StateLabel: qf01Tripped ? 'OPEN · 86-LOCKOUT' : 'CLOSED · IN SERVICE',
    qf02Closed: true,
    qf02StateLabel: 'CLOSED · IN SERVICE',
    gooseHealthy: true,
    northFeederMw: +(northPowerKw / 1000).toFixed(2),
    southFeederMw: +(southPowerKw / 1000).toFixed(2),
  }

  const fireActive = params.scenario === 'THERMAL_RUNAWAY'
  const fireSystem: FireStationStatus = {
    fk5112Released: fireActive,
    fk5112Label: fireActive ? 'DISCHARGED → BESS-A2' : 'ARMED · 4.2 MPa STANDBY',
    waterMistActive: fireActive,
    waterMistLabel: fireActive
      ? purge
        ? 'HOLDING COOL · 11.8 MPa'
        : 'SPRAYING · 12.2 MPa'
      : 'STANDBY · 12.0 MPa',
    manifoldPressureMPa: fireActive ? (purge ? 11.8 : 12.2) : 4.2,
  }

  return {
    ...base,
    totalActivePowerMw: +(totalPowerKw / 1000).toFixed(2),
    averageSocPct: +(socSum / Math.max(1, cabinCount)).toFixed(1),
    maxStationTempC,
    maxStationH2Ppm,
    minInsulationKOhm,
    minInsulationOhmPerVolt: +minInsulationOhmPerVolt.toFixed(1),
    activeSeverity,
    telemetryById,
    sopChecklist,
    fieldPurgeActive: purge,
    holdoutElapsedSec: effectiveHoldoutSec,
    holdoutRequiredSec: HOLDOUT_REQUIRED_SEC,
    holdoutComplete,
    resetGateUnlocked,
    allSopCompleted,
    completedSopCount,
    totalSopCount,
    gisBreakers,
    fireSystem,
  }
}

export function projectSnapshotForReplay(
  baseSnapshot: TrackAEvaluatedSnapshot,
  replay: ReplayStepSnapshot | null
): TrackAEvaluatedSnapshot {
  if (!replay) {
    return baseSnapshot
  }

  const telemetryById = {} as Record<EquipmentId, EquipmentTelemetry>
  for (const spec of EQUIPMENT_LIST) {
    telemetryById[spec.id] = { ...baseSnapshot.telemetryById[spec.id] }
  }

  if (replay.scenario === 'THERMAL_RUNAWAY') {
    if (replay.qf01Closed) {
      for (const healthyNorthId of ['BESS-A1', 'BESS-A3', 'BESS-A4'] as const) {
        const unit = telemetryById[healthyNorthId]
        telemetryById[healthyNorthId] = {
          ...unit,
          severity: 'normal',
          powerKw: 5850,
          currentA: +((5850 * 1000) / unit.voltageV).toFixed(1),
          dcContactorClosed: true,
          acBreakerClosed: true,
          activeAlarmCode: null,
          activeAlarmTextZh: null,
          activeAlarmTextEn: null,
        }
      }
      const pcsA2 = telemetryById['PCS-TX-A2']
      telemetryById['PCS-TX-A2'] = {
        ...pcsA2,
        severity: 'normal',
        powerKw: 11700,
        currentA: +((11700 * 1000) / pcsA2.voltageV).toFixed(1),
        acBreakerClosed: true,
        activeAlarmCode: null,
        activeAlarmTextZh: null,
        activeAlarmTextEn: null,
      }

      const a2 = telemetryById['BESS-A2']
      const a2PowerKw = replay.dcContactorClosed ? 5850 : 0
      telemetryById['BESS-A2'] = {
        ...a2,
        powerKw: a2PowerKw,
        currentA: a2PowerKw > 0 ? +((a2PowerKw * 1000) / a2.voltageV).toFixed(1) : 0,
        dcContactorClosed: replay.dcContactorClosed,
        acBreakerClosed: true,
        fireAgentReleased: replay.fk5112Released,
      }

      const pcsA1 = telemetryById['PCS-TX-A1']
      const pcsA1PowerKw = replay.dcContactorClosed ? 11700 : 5850
      telemetryById['PCS-TX-A1'] = {
        ...pcsA1,
        severity: replay.dcContactorClosed ? 'warning' : 'alarm',
        powerKw: pcsA1PowerKw,
        currentA: +((pcsA1PowerKw * 1000) / pcsA1.voltageV).toFixed(1),
        acBreakerClosed: true,
      }
    } else {
      telemetryById['BESS-A2'] = {
        ...telemetryById['BESS-A2'],
        fireAgentReleased: replay.fk5112Released,
      }
    }

    telemetryById['FIRE-PUMP'] = {
      ...telemetryById['FIRE-PUMP'],
      severity: replay.fk5112Released ? 'alarm' : 'normal',
      fireAgentReleased: replay.fk5112Released,
      activeAlarmCode: replay.fk5112Released ? telemetryById['FIRE-PUMP'].activeAlarmCode : null,
    }
  } else if (replay.scenario === 'INSULATION_LOW') {
    const b2 = telemetryById['BESS-B2']
    const pcsB1 = telemetryById['PCS-TX-B1']
    if (replay.stepIndex === 0) {
      telemetryById['BESS-B2'] = {
        ...b2,
        powerKw: 5850,
        currentA: +((5850 * 1000) / b2.voltageV).toFixed(1),
        dcContactorClosed: true,
      }
      telemetryById['PCS-TX-B1'] = {
        ...pcsB1,
        powerKw: 11700,
        currentA: +((11700 * 1000) / pcsB1.voltageV).toFixed(1),
      }
    } else if (replay.stepIndex === 1) {
      telemetryById['BESS-B2'] = {
        ...b2,
        powerKw: 0,
        currentA: 0,
        dcContactorClosed: true,
      }
      telemetryById['PCS-TX-B1'] = {
        ...pcsB1,
        powerKw: 5850,
        currentA: +((5850 * 1000) / pcsB1.voltageV).toFixed(1),
      }
    }
  } else if (replay.scenario === 'THERMAL_GRADIENT' && replay.stationActivePowerMw >= 46.5) {
    const a3 = telemetryById['BESS-A3']
    const pcsA2 = telemetryById['PCS-TX-A2']
    telemetryById['BESS-A3'] = {
      ...a3,
      powerKw: 5850,
      currentA: +((5850 * 1000) / a3.voltageV).toFixed(1),
    }
    telemetryById['PCS-TX-A2'] = {
      ...pcsA2,
      powerKw: 11700,
      currentA: +((11700 * 1000) / pcsA2.voltageV).toFixed(1),
    }
  }

  const gisBreakers: GisBreakerStatus = {
    qf01Closed: replay.qf01Closed,
    qf01StateLabel: replay.qf01Closed ? 'CLOSED · IN SERVICE' : 'OPEN · 86-LOCKOUT',
    qf02Closed: replay.qf02Closed,
    qf02StateLabel: replay.qf02Closed ? 'CLOSED · IN SERVICE' : 'OPEN · TRIP',
    gooseHealthy: true,
    northFeederMw: replay.northFeederMw,
    southFeederMw: replay.southFeederMw,
  }

  const fireSystem: FireStationStatus = {
    fk5112Released: replay.fk5112Released,
    fk5112Label: replay.fk5112Released
      ? 'DISCHARGED → BESS-A2'
      : 'ARMED · 4.2 MPa STANDBY',
    waterMistActive: replay.fk5112Released,
    waterMistLabel: replay.fk5112Released ? 'SPRAYING · 12.2 MPa' : 'STANDBY · 12.0 MPa',
    manifoldPressureMPa: replay.fk5112Released ? 12.2 : 4.2,
  }

  return {
    ...baseSnapshot,
    totalActivePowerMw: replay.stationActivePowerMw,
    telemetryById,
    gisBreakers,
    fireSystem,
  }
}

export function buildFaultDrillReportMarkdown(
  state: TrackAState,
  snapshot: TrackAEvaluatedSnapshot
): string {
  const preset = SCENARIO_PRESETS[state.scenario]
  const activeReplay =
    state.replayStepIndex !== null
      ? deriveReplayStepSnapshot(state.scenario, state.replayStepIndex)
      : null
  const clearanceRows = getClearanceAuditRows()

  const sopStatusSummary =
    snapshot.totalSopCount === 0
      ? 'NOMINAL STANDBY (无活动故障工单)'
      : snapshot.allSopCompleted
        ? `SIGNED OFF (${snapshot.completedSopCount}/${snapshot.totalSopCount} 闭环签核完成)`
        : snapshot.resetGateUnlocked
          ? `RESET GATE UNLOCKED (${snapshot.completedSopCount}/${snapshot.totalSopCount} 待完成签核)`
          : `HARDWARE INTERLOCK ACTIVE (${snapshot.completedSopCount}/${snapshot.totalSopCount} 防误闭锁中)`

  const timelineSection =
    snapshot.protectionTimeline.length === 0
      ? ['- 全站保护出口处于热备用实时监视态 (IEC 61850-8-1 GOOSE < 10ms)'].join('\n')
      : snapshot.protectionTimeline
          .map((ev, idx) => {
            const stepSnap = deriveReplayStepSnapshot(state.scenario, idx)
            const powerTag = stepSnap
              ? ` | P_station=${stepSnap.stationActivePowerMw.toFixed(2)}MW | Target=${stepSnap.focusEquipmentId} | Relay=${stepSnap.actingRelay}`
              : ''
            return `- **t+${ev.tOffsetMs}ms** · \`${ev.actor}\` (${ev.standardRef})${powerTag}\n  - ${ev.actionZh}\n  - ${ev.actionEn}`
          })
          .join('\n')

  const sopSection =
    snapshot.sopChecklist.length === 0
      ? '- 当前无活动故障工单 (No active SOP checklist items).'
      : snapshot.sopChecklist
          .map((item) => {
            const statusText = item.completed
              ? 'COMPLETED'
              : item.lockedReasonZh
                ? `LOCKED — ${item.lockedReasonZh}`
                : 'PENDING OPERATOR VERIFICATION'
            return `- [${item.completed ? 'x' : ' '}] **${item.code}** (\`${item.phase}\`) ${item.titleZh} / ${item.titleEn}\n  - Status: **${statusText}**`
          })
          .join('\n')

  const clearanceSection = clearanceRows
    .map(
      (row) =>
        `- **${row.labelZh}** (${row.standardClause}): 实测 \`${row.measuredM.toFixed(2)}m\` (欧氏距离 \`${row.euclideanM.toFixed(2)}m\`, P1 \`[${row.fromPoint.join(', ')}]m\` -> P2 \`[${row.toPoint.join(', ')}]m\`) vs 规范下限 \`≥${row.requiredMinM.toFixed(1)}m\` · 裕度 \`+${row.marginM.toFixed(2)}m (+${row.marginPct.toFixed(1)}%)\` [${row.passed ? 'PASS' : 'FAIL'}]`
    )
    .join('\n')

  return [
    '# 50MW / 100.00 MWh 液冷储能电站故障演练与应急 SOP 签核报告',
    '',
    '## 1. 电站容量架构与演练元数据 (Station Architecture & Drill Metadata)',
    `- **Report Timestamp (ISO)**: \`${snapshot.timestampIso}\``,
    `- **Simulation Clock**: \`1Hz T+${String(state.tick).padStart(4, '0')}s\``,
    `- **Calibrated Station Capacity**: \`50 MW / 100.00 MWh\` (\`8 × 12.50MWh\` Twin Liquid-Cooled Blocks = \`100.00 MWh\`, \`50.00 MWh\` per Fire Zone A/B satisfying GB 51048 ≤ 50MWh, \`2.14h\` full-load discharge @ \`46.8MW\`, \`4 × 12.5MW\` PCS-TX Skids)`,
    `- **Fault Scenario**: \`${state.scenario}\` — ${preset.badgeCode} (${preset.titleZh} / ${preset.titleEn})`,
    `- **Operational Severity**: \`${snapshot.activeSeverity.toUpperCase()}\``,
    `- **Field Purge & Fault Clearance**: \`${snapshot.fieldPurgeActive ? 'ACTIVE' : 'INACTIVE'}\``,
    `- **30-Min Safety Holdout Timer**: \`${formatHoldoutMmSs(state.holdoutElapsedSec)} / ${formatHoldoutMmSs(HOLDOUT_REQUIRED_SEC)}\` (${state.holdoutElapsedSec >= HOLDOUT_REQUIRED_SEC ? 'COMPLETED' : 'IN_PROGRESS'})`,
    `- **Event Replay Cursor**: \`${activeReplay ? `t+${activeReplay.tOffsetMs}ms (${activeReplay.focusEquipmentId} · ${activeReplay.stationActivePowerMw.toFixed(2)}MW)` : 'LIVE STATE'}\``,
    `- **SOP Overall Status**: **${sopStatusSummary}**`,
    '',
    '## 2. 实时一次系统遥测快照 (Primary Telemetry & Breaker Snapshot)',
    `- **Total Station Active Power**: \`${snapshot.totalActivePowerMw.toFixed(2)} MW\` (North QF01: \`${snapshot.gisBreakers.northFeederMw.toFixed(2)} MW\` [${snapshot.gisBreakers.qf01StateLabel}] | South QF02: \`${snapshot.gisBreakers.southFeederMw.toFixed(2)} MW\` [${snapshot.gisBreakers.qf02StateLabel}])`,
    `- **Average SOC / 35kV Bus / Grid Freq**: \`${snapshot.averageSocPct.toFixed(1)} %\` | \`${snapshot.busVoltageKv.toFixed(2)} kV\` | \`${snapshot.gridFrequencyHz.toFixed(3)} Hz\``,
    `- **Peak Cell Temperature / Peak H2 / Min DC Insulation**: \`${snapshot.maxStationTempC.toFixed(1)} °C\` | \`${snapshot.maxStationH2Ppm} ppm\` | \`${snapshot.minInsulationKOhm} kΩ (${snapshot.minInsulationOhmPerVolt.toFixed(1)} Ω/V)\``,
    `- **Fire Suppression Manifold**: FK-5-1-12 \`${snapshot.fireSystem.fk5112Label}\` | Water Mist \`${snapshot.fireSystem.waterMistLabel}\``,
    '',
    '## 3. IEC 61850 毫秒级保护动作时序 (IEC 61850 Millisecond Event Replay)',
    timelineSection,
    '',
    '## 4. 硬件防误闭锁应急 SOP 签核清单 (Hardware-Interlocked SOP Checklist)',
    sopSection,
    '',
    '## 5. GB 51048 / NFPA 855 三维坐标防火间距审计 (3D Clearance Provenance)',
    clearanceSection,
    '',
    '## 6. 工程作者与技术交流联系卡 (Engineering Author Contact)',
    '- **Email**: fiee973939@gmail.com',
    '- **Phone / WhatsApp**: +1 (448) 442-6128 (wa.me/14484426128)',
    '- **X (Twitter)**: @ZzgTylor (x.com/ZzgTylor)',
    '',
  ].join('\n')
}

export function trackAReducer(state: TrackAState, action: TrackAAction): TrackAState {
  switch (action.type) {
    case 'INJECT_SCENARIO': {
      const preset = SCENARIO_PRESETS[action.scenario]
      return {
        ...state,
        scenario: action.scenario,
        fieldPurgeActive: false,
        holdoutElapsedSec: 0,
        replayStepIndex: null,
        completedSopIds: [],
        selectedId: preset.defaultSelectedId,
        cameraWaypoint: preset.defaultWaypoint,
        rightTab: action.scenario === 'NONE' ? state.rightTab : 'protection_sop',
      }
    }
    case 'SET_FIELD_PURGE': {
      if (state.scenario === 'NONE') return state
      const nextCompleted = action.active
        ? state.completedSopIds
        : state.completedSopIds.filter((id) => !RESET_GATE_IDS.has(id))
      return {
        ...state,
        fieldPurgeActive: action.active,
        holdoutElapsedSec: action.active ? state.holdoutElapsedSec : 0,
        completedSopIds: nextCompleted,
      }
    }
    case 'TOGGLE_FIELD_PURGE': {
      if (state.scenario === 'NONE') return state
      const nextActive = !state.fieldPurgeActive
      const nextCompleted = nextActive
        ? state.completedSopIds
        : state.completedSopIds.filter((id) => !RESET_GATE_IDS.has(id))
      return {
        ...state,
        fieldPurgeActive: nextActive,
        holdoutElapsedSec: 0,
        completedSopIds: nextCompleted,
      }
    }
    case 'FAST_FORWARD_HOLDOUT': {
      if (state.scenario !== 'THERMAL_RUNAWAY' || !state.fieldPurgeActive) {
        return state
      }
      return {
        ...state,
        holdoutElapsedSec: HOLDOUT_REQUIRED_SEC,
      }
    }
    case 'SELECT_REPLAY_STEP': {
      if (action.index === null) {
        return {
          ...state,
          replayStepIndex: null,
        }
      }
      const stepSnap = deriveReplayStepSnapshot(state.scenario, action.index)
      if (!stepSnap) {
        return {
          ...state,
          replayStepIndex: null,
        }
      }
      return {
        ...state,
        replayStepIndex: stepSnap.stepIndex,
        selectedId: stepSnap.focusEquipmentId,
        cameraWaypoint: stepSnap.cameraWaypoint,
        rightTab: 'protection_sop',
      }
    }
    case 'TOGGLE_SOP_ITEM': {
      const snapshot = evaluateTrackASnapshot({
        scenario: state.scenario,
        tick: state.tick,
        completedSopIds: state.completedSopIds,
        fieldPurgeActive: state.fieldPurgeActive,
        holdoutElapsedSec: action.enforceHoldout ? state.holdoutElapsedSec : undefined,
      })
      const target = snapshot.sopChecklist.find((item) => item.id === action.itemId)
      if (!target) return state
      if (target.phase === 'auto_interlock') return state
      if (target.lockedReasonZh !== null) return state

      const exists = state.completedSopIds.includes(action.itemId)
      const nextIds = exists
        ? state.completedSopIds.filter((id) => id !== action.itemId)
        : [...state.completedSopIds, action.itemId]
      return {
        ...state,
        completedSopIds: nextIds,
      }
    }
    case 'TICK': {
      const nextHoldout =
        state.scenario === 'THERMAL_RUNAWAY' && state.fieldPurgeActive
          ? Math.min(HOLDOUT_REQUIRED_SEC, state.holdoutElapsedSec + 1)
          : state.holdoutElapsedSec
      return {
        ...state,
        tick: state.tick + 1,
        holdoutElapsedSec: nextHoldout,
      }
    }
    case 'TOGGLE_CLOCK':
      return {
        ...state,
        isRunning: !state.isRunning,
      }
    case 'SELECT_EQUIPMENT': {
      const nextWaypoint =
        action.flyCamera && action.id ? EQUIPMENT_WAYPOINT_MAP[action.id] : state.cameraWaypoint
      return {
        ...state,
        selectedId: action.id,
        cameraWaypoint: nextWaypoint,
      }
    }
    case 'SET_WAYPOINT':
      return {
        ...state,
        cameraWaypoint: action.waypoint,
      }
    case 'TOGGLE_COMPLIANCE_RULERS':
      return {
        ...state,
        showComplianceRulers: !state.showComplianceRulers,
      }
    case 'TOGGLE_POWER_FLOW':
      return {
        ...state,
        showPowerFlow: !state.showPowerFlow,
      }
    case 'SET_RIGHT_TAB':
      return {
        ...state,
        rightTab: action.tab,
      }
    case 'INSPECT_CLEARANCE_RULE': {
      const target = CLEARANCE_PROVENANCE_MAP[action.ruleId]
      return {
        ...state,
        rightTab: 'spatial_compliance',
        activeClearanceRuleId: action.ruleId,
        showComplianceRulers: true,
        cameraWaypoint: target ? target.waypoint : state.cameraWaypoint,
        selectedId: target ? target.focusEquipmentId : state.selectedId,
      }
    }
  }
}
