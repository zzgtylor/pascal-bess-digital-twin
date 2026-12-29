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
  SopChecklistItem,
  StationSnapshot,
} from '../../domain/types'

export type RightDrawerTab = 'protection_sop' | 'spatial_compliance'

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
}

export interface TrackAEvaluatedSnapshot extends StationSnapshot {
  minInsulationOhmPerVolt: number
  fieldPurgeActive: boolean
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
  | { type: 'TOGGLE_SOP_ITEM'; itemId: string }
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
    badgeCode: 'NOMINAL · 46.8MW',
    titleZh: '正常额定调峰运行',
    titleEn: 'Normal 46.8MW Peak-Shaving',
    thresholdTag: 'ΔT ≤ 2.5°C · R_iso > 840 kΩ · H2 ≤ 4 ppm',
    defaultSelectedId: 'GIS-35KV',
    defaultWaypoint: 'overview',
    purgeButtonLabelZh: '系统工况正常',
    purgeActionDetailZh: '全站 8 舱 4 撬并网调峰，IEC 61850 GOOSE 与绝缘监测实时守护中。',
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
    purgeActionDetailZh: '执行 Y 型滤网清洗排气，使液冷压差恢复至 116 kPa、簇温差 ΔT 回落至 2.1°C (< 2.5°C)。',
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
    purgeActionDetailZh: '消除汇流排凝露并分段兆欧表摇测，使直流对地绝缘恢复至 720 kΩ (> 650 kΩ / ≥ 100 Ω/V)。',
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
    purgeActionDetailZh: '启动 ATEX 防爆负压抽排与细水雾持续降温，使 H2 < 25 ppm (18 ppm)、T_max < 45°C (34.2°C)、ΔT < 2.5°C、绝缘 > 650 kΩ。',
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

const CLEARANCE_TARGET_MAP: Record<
  string,
  { waypoint: CameraWaypointId; focusEquipmentId: EquipmentId }
> = {
  'cabin-end-to-end': { waypoint: 'cabinCloseup', focusEquipmentId: 'BESS-A2' },
  'cabin-side-to-side': { waypoint: 'zoneA', focusEquipmentId: 'BESS-A4' },
  'fire-zone-break': { waypoint: 'fireLane', focusEquipmentId: 'BESS-B1' },
  'cabin-to-tx': { waypoint: 'pcsSkid', focusEquipmentId: 'PCS-TX-A1' },
  'ring-fire-lane': { waypoint: 'gisControl', focusEquipmentId: 'GIS-35KV' },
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
    feederTitleZh: '35kV 北一馈线 QF01 (Zone A · 50MWh)',
    fireZoneLabel: 'ZONE-A',
    branches: [
      { pcsId: 'PCS-TX-A1', cabinIds: ['BESS-A1', 'BESS-A2'] },
      { pcsId: 'PCS-TX-A2', cabinIds: ['BESS-A3', 'BESS-A4'] },
    ],
  },
  {
    feederId: 'QF02',
    feederTitleZh: '35kV 南二馈线 QF02 (Zone B · 50MWh)',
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

export function createInitialTrackAState(): TrackAState {
  return {
    scenario: 'NONE',
    tick: 0,
    isRunning: true,
    fieldPurgeActive: false,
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
    const marginM = +(rule.measuredM - rule.requiredMinM).toFixed(2)
    const marginPct = +((marginM / rule.requiredMinM) * 100).toFixed(1)
    const target = CLEARANCE_TARGET_MAP[rule.id] ?? {
      waypoint: 'overview' as CameraWaypointId,
      focusEquipmentId: 'GIS-35KV' as EquipmentId,
    }
    return {
      ...rule,
      marginM,
      marginPct,
      passed: rule.measuredM >= rule.requiredMinM,
      waypoint: target.waypoint,
      focusEquipmentId: target.focusEquipmentId,
    }
  })
}

function rebuildSopWithTelemetry(
  baseChecklist: SopChecklistItem[],
  scenario: FaultScenarioId,
  completedSet: ReadonlySet<string>,
  telemetryById: Record<EquipmentId, EquipmentTelemetry>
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
    return {
      ...item,
      completed: safeReentry && completedSet.has(item.id),
      lockedReasonZh: safeReentry
        ? null
        : `安全死锁：H2 = ${a2.h2Ppm.toFixed(0)} ppm (限值 <50 ppm)，T_max = ${a2.maxCellTempC.toFixed(1)}°C — 严禁开舱或合闸`,
      lockedReasonEn: safeReentry
        ? null
        : `Safety Lockout: H2 = ${a2.h2Ppm.toFixed(0)} ppm (limit <50), T_max = ${a2.maxCellTempC.toFixed(1)}°C — DO NOT OPEN OR RE-ENERGIZE`,
    }
  })
}

export function evaluateTrackASnapshot(params: {
  scenario: FaultScenarioId
  tick: number
  completedSopIds: Iterable<string>
  fieldPurgeActive: boolean
}): TrackAEvaluatedSnapshot {
  const completedSet = new Set(params.completedSopIds)
  const base = computeStationSnapshot(params.scenario, params.tick, completedSet)
  const purge = params.fieldPurgeActive && params.scenario !== 'NONE'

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
      const gateSigned = completedSet.has('tr-4')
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
        activeAlarmTextZh:
          'ATEX 负压抽排达标：H2 = 18 ppm (<25 ppm)，CO = 11 ppm，T_max = 34.2°C (<45°C)，进场解锁条件满足',
        activeAlarmTextEn:
          'ATEX purge complete: H2 = 18 ppm (<25), CO = 11 ppm, T_max = 34.2°C (<45°C); re-entry gate unlocked',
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
    telemetryById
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
    resetGateUnlocked,
    allSopCompleted,
    completedSopCount,
    totalSopCount,
    gisBreakers,
    fireSystem,
  }
}

export function trackAReducer(state: TrackAState, action: TrackAAction): TrackAState {
  switch (action.type) {
    case 'INJECT_SCENARIO': {
      const preset = SCENARIO_PRESETS[action.scenario]
      return {
        ...state,
        scenario: action.scenario,
        fieldPurgeActive: false,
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
        completedSopIds: nextCompleted,
      }
    }
    case 'TOGGLE_SOP_ITEM': {
      const snapshot = evaluateTrackASnapshot({
        scenario: state.scenario,
        tick: state.tick,
        completedSopIds: state.completedSopIds,
        fieldPurgeActive: state.fieldPurgeActive,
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
    case 'TICK':
      return {
        ...state,
        tick: state.tick + 1,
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
      const target = CLEARANCE_TARGET_MAP[action.ruleId]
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
