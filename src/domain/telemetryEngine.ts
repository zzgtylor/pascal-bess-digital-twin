import { EQUIPMENT_LIST, EQUIPMENT_SPECS } from './stationData'
import type {
  EquipmentId,
  EquipmentTelemetry,
  FaultScenarioId,
  OperationalSeverity,
  ProtectionEvent,
  SopChecklistItem,
  StationSnapshot,
} from './types'

function wave(tick: number, seed: number, amp: number): number {
  return Math.sin(tick * 0.35 + seed * 1.7) * amp
}

function buildProtectionTimeline(scenario: FaultScenarioId): ProtectionEvent[] {
  switch (scenario) {
    case 'NONE':
      return []
    case 'THERMAL_GRADIENT':
      return [
        {
          tOffsetMs: 0,
          actor: 'BMS-A3 Cluster #29',
          actionZh: '检测到电芯温差 ΔT = 9.4°C (> 8.0°C 一级告警阈值)',
          actionEn: 'Detected cell ΔT = 9.4°C (> 8.0°C Level-1 warning threshold)',
          standardRef: 'GB/T 36276 §6.4',
        },
        {
          tOffsetMs: 120,
          actor: 'TMS Liquid Chiller A3',
          actionZh: '乙二醇主循环泵提速至 100% 满占空比，旁通电子膨胀阀全开',
          actionEn: 'Glycol circulation pump ramped to 100% PWM; bypass EEV opened full',
          standardRef: 'TMS Auto-Boost PID',
        },
        {
          tOffsetMs: 260,
          actor: 'EMS Dispatch Loop',
          actionZh: '自动将 BESS-A3 有功功率限制至 50% (1,450 kW) 并维持母线无功支撑',
          actionEn: 'Derated BESS-A3 active power to 50% (1,450 kW) while preserving reactive var support',
          standardRef: 'IEC 61850 GGIO Derate',
        },
      ]
    case 'INSULATION_LOW':
      return [
        {
          tOffsetMs: 0,
          actor: 'IMD-B2 Bender ISO1685',
          actionZh: '正对地绝缘阻抗跌至 68 kΩ (51.1 Ω/V < 75 Ω/V 二级跳闸限值)',
          actionEn: 'DC+ to earth insulation dropped to 68 kΩ (51.1 Ω/V < 75 Ω/V Level-2 trip threshold)',
          standardRef: 'GB/T 36276 / IEC 61557-8',
        },
        {
          tOffsetMs: 45,
          actor: 'PCS-TX-B1 Branch 2',
          actionZh: '通过 GOOSE 报文闭锁 IGBT 脉冲并执行零电流软停机',
          actionEn: 'Blocked IGBT gating via GOOSE fast message; zero-current soft stop executed',
          standardRef: 'IEC 61850-8-1 GOOSE <10ms',
        },
        {
          tOffsetMs: 95,
          actor: 'BMS-B2 High-Voltage Box',
          actionZh: '分断簇级直流接触器 KM1/KM2，物理隔离 BESS-B2 直流母排',
          actionEn: 'Opened DC cluster contactors KM1/KM2, isolating BESS-B2 DC busbar',
          standardRef: 'UL 9540A DC Isolation',
        },
      ]
    case 'THERMAL_RUNAWAY':
      return [
        {
          tOffsetMs: 0,
          actor: 'BMS-A2 + Gas Detector',
          actionZh: '复合判据触发：#184 电芯 138.6°C (dT/dt = 2.4°C/s) 且 H2 = 340 ppm、CO = 410 ppm',
          actionEn: 'Multi-sensor voting triggered: Cell #184 at 138.6°C (2.4°C/s) with H2 = 340 ppm & CO = 410 ppm',
          standardRef: 'NFPA 855 / GB 51048 §8.3',
        },
        {
          tOffsetMs: 18,
          actor: 'BMS-A2 HV Contactor',
          actionZh: '毫秒级分断 BESS-A2 全部 12 簇高压直流接触器与熔断脱扣器',
          actionEn: 'Millisecond trip of all 12 HVDC cluster contactors and pyro-disconnects in BESS-A2',
          standardRef: 'IEC 62619 Short-Circuit Trip',
        },
        {
          tOffsetMs: 82,
          actor: 'PCS-TX-A1/A2 & GIS-35KV QF01',
          actionZh: '35kV 北一馈线断路器 QF01 86 闭锁联跳，PCS-TX-A1/A2 停机隔离整个北区 Zone A (0.0 MW)，南区 Zone B QF02 (~23.4 MW) 持续支撑 35kV 母线',
          actionEn: '35kV breaker QF01 86-lockout tripped; PCS-TX-A1/A2 stopped to isolate entire North Zone A (0.0 MW) while South Zone B QF02 (~23.4 MW) sustains the 35kV bus',
          standardRef: 'IEEE C37.2 86-Lockout Relay',
        },
        {
          tOffsetMs: 210,
          actor: 'HVAC & Damper Interlock',
          actionZh: '切断液冷机组与新风风扇电源，电动防火风阀全闭锁死氧气补给',
          actionEn: 'Cut HVAC power and sealed motorized fire dampers to starve oxygen ingress',
          standardRef: 'NFPA 855 Explosion Prevention',
        },
        {
          tOffsetMs: 650,
          actor: 'FIRE-PUMP FK-5-1-12 Manifold',
          actionZh: '电磁瓶头阀开启，向 BESS-A2 舱内喷放全氟己酮洁净气体并启动细水雾持续降温',
          actionEn: 'Solenoid actuator opened; discharged FK-5-1-12 clean agent into BESS-A2 with water-mist cooling',
          standardRef: 'NFPA 2001 / GB 51048 Fire Matrix',
        },
      ]
  }
}

function buildSopChecklist(
  scenario: FaultScenarioId,
  completedIds: ReadonlySet<string>,
  telemetryById: Record<EquipmentId, EquipmentTelemetry>
): SopChecklistItem[] {
  if (scenario === 'NONE') return []

  if (scenario === 'THERMAL_GRADIENT') {
    const a3 = telemetryById['BESS-A3']
    const canRestore = a3.deltaTempC < 5.0
    return [
      {
        id: 'tg-1',
        code: 'SOP-TMS-01',
        phase: 'auto_interlock',
        titleZh: '自动降额 50% 与液冷满载增压',
        titleEn: 'Auto 50% Power Derating & Chiller Full Boost',
        detailZh: 'EMS 已自动压降 BESS-A3 功率至 1.45MW，液冷泵转速提升至 3,200 rpm。',
        detailEn: 'EMS lowered BESS-A3 setpoint to 1.45MW and boosted glycol pump to 3,200 rpm.',
        completed: true,
        lockedReasonZh: null,
        lockedReasonEn: null,
      },
      {
        id: 'tg-2',
        code: 'SOP-TMS-02',
        phase: 'operator_verify',
        titleZh: '核查液冷管路压差 ΔP 与膨胀罐液位',
        titleEn: 'Verify Coolant Differential Pressure ΔP & Expansion Tank Level',
        detailZh: '当前压差 62 kPa（偏低，疑似滤网微堵或气蚀），派发巡检工单排空气体。',
        detailEn: 'Current ΔP is 62 kPa (below 115 kPa nominal, indicating strainer blockage or air pocket). Dispatch field bleed order.',
        completed: completedIds.has('tg-2'),
        lockedReasonZh: null,
        lockedReasonEn: null,
      },
      {
        id: 'tg-3',
        code: 'SOP-TMS-03',
        phase: 'reset_gate',
        titleZh: '解除功率降额闭锁',
        titleEn: 'Release Power Derating Lockout',
        detailZh: '恢复额定 5.8MW 充放电前，簇内最大温差必须回落至 < 5.0°C。',
        detailEn: 'Cluster ΔT must recover below 5.0°C before releasing full 5.8MW dispatch.',
        completed: canRestore && completedIds.has('tg-3'),
        lockedReasonZh: canRestore ? null : `闭锁中：当前温差 ${a3.deltaTempC.toFixed(1)}°C ≥ 5.0°C 安全复归线`,
        lockedReasonEn: canRestore ? null : `Interlock active: ΔT ${a3.deltaTempC.toFixed(1)}°C ≥ 5.0°C reset limit`,
      },
    ]
  }

  if (scenario === 'INSULATION_LOW') {
    const b2 = telemetryById['BESS-B2']
    const safeToClose = b2.insulationOhmPerVolt >= 100
    return [
      {
        id: 'ins-1',
        code: 'SOP-IMD-01',
        phase: 'auto_interlock',
        titleZh: 'PCS 软停机与簇接触器物理隔离',
        titleEn: 'PCS Zero-Current Stop & DC Contactor Open',
        detailZh: 'BESS-B2 直流接触器已分断，防止单点接地演化为直流电弧短路。',
        detailEn: 'BESS-B2 DC contactors opened automatically to prevent single earth fault escalating into DC arc flash.',
        completed: true,
        lockedReasonZh: null,
        lockedReasonEn: null,
      },
      {
        id: 'ins-2',
        code: 'SOP-IMD-02',
        phase: 'operator_verify',
        titleZh: '定位潮湿凝露汇流排与液冷快插接头',
        titleEn: 'Inspect Busbar Condensation & Quick-Disconnect Coolant Couplings',
        detailZh: '分段摇测 #49-#60 电池簇正负母排对壳体绝缘，排查凝露或冷却液微渗。',
        detailEn: 'Perform sectional megger test across Clusters #49-#60 to isolate condensation or glycol micro-leak.',
        completed: completedIds.has('ins-2'),
        lockedReasonZh: null,
        lockedReasonEn: null,
      },
      {
        id: 'ins-3',
        code: 'SOP-IMD-03',
        phase: 'reset_gate',
        titleZh: '合闸复归闭锁校验 (≥100 Ω/V)',
        titleEn: 'DC Contactor Re-Close Interlock Gate (≥100 Ω/V)',
        detailZh: '系统硬件联锁禁止在绝缘低于 135 kΩ (100 Ω/V) 时强行合闸。',
        detailEn: 'Hardware interlock blocks contactor re-closure while insulation remains below 135 kΩ (100 Ω/V).',
        completed: safeToClose && completedIds.has('ins-3'),
        lockedReasonZh: safeToClose
          ? null
          : `硬件防误闭锁：当前绝缘 ${b2.insulationKOhm.toFixed(0)} kΩ (${b2.insulationOhmPerVolt.toFixed(1)} Ω/V < 100 Ω/V)`,
        lockedReasonEn: safeToClose
          ? null
          : `Hardware Lockout: ${b2.insulationKOhm.toFixed(0)} kΩ (${b2.insulationOhmPerVolt.toFixed(1)} Ω/V < 100 Ω/V)`,
      },
    ]
  }

  const a2 = telemetryById['BESS-A2']
  const safeReentry = a2.h2Ppm < 50 && a2.maxCellTempC < 45
  return [
    {
      id: 'tr-1',
      code: 'SOP-TR-01',
      phase: 'auto_interlock',
      titleZh: '毫秒级三级电气跳闸 + 全氟己酮联动喷放',
      titleEn: '3-Tier Electrical Trip (<100ms) + FK-5-1-12 Clean-Agent Discharge',
      detailZh: 'BESS-A2 接触器、PCS-TX-A1 与 35kV QF01 已联跳，全氟己酮与细水雾持续抑制复燃。',
      detailEn: 'BESS-A2 contactors, PCS-TX-A1, and 35kV breaker QF01 tripped; FK-5-1-12 and water mist active.',
      completed: true,
      lockedReasonZh: null,
      lockedReasonEn: null,
    },
    {
      id: 'tr-2',
      code: 'SOP-TR-02',
      phase: 'operator_verify',
      titleZh: '划定 30m 防爆警戒区并严禁人工开舱门',
      titleEn: 'Establish 30m Blast Perimeter — Strictly Prohibit Opening Cabin Doors',
      detailZh: '富燃可燃气体（H2 340 ppm）遇突发开舱补氧易诱发爆燃，仅通过红外热像仪远端监看顶盖泄爆板。',
      detailEn: 'Opening doors introduces oxygen to H2-rich off-gas and risks deflagration. Monitor roof NFPA 68 vents remotely via thermal CCTV.',
      completed: completedIds.has('tr-2'),
      lockedReasonZh: null,
      lockedReasonEn: null,
    },
    {
      id: 'tr-3',
      code: 'SOP-TR-03',
      phase: 'operator_verify',
      titleZh: '联动邻舱 BESS-A1 / BESS-A4 紧急限功率防热蔓延',
      titleEn: 'Curtail Neighbor Cabins BESS-A1 / BESS-A4 & Activate Boundary Spray',
      detailZh: '利用 4.04m 端向与 4.26m 侧向间距优势，保持邻舱液冷满开监控外壳温升。',
      detailEn: 'Maintain full cooling on neighboring cabins across the 4.04m/4.26m fire clearances to monitor shell temperature.',
      completed: completedIds.has('tr-3'),
      lockedReasonZh: null,
      lockedReasonEn: null,
    },
    {
      id: 'tr-4',
      code: 'SOP-TR-04',
      phase: 'reset_gate',
      titleZh: '防爆负压排风与人工进场解锁门禁',
      titleEn: 'ATEX Negative-Pressure Exhaust & Field Re-Entry Gate',
      detailZh: '仅当 H2 < 50 ppm（< 1.25% LEL）、CO < 35 ppm 且最高电芯温度连续 30 分钟 < 45°C 方可解锁。',
      detailEn: 'Unlocks only after H2 < 50 ppm (< 1.25% LEL), CO < 35 ppm, and T_max < 45°C sustained for 30 minutes.',
      completed: safeReentry && completedIds.has('tr-4'),
      lockedReasonZh: safeReentry
        ? null
        : `安全死锁：H2 = ${a2.h2Ppm.toFixed(0)} ppm (限值 <50 ppm)，T_max = ${a2.maxCellTempC.toFixed(1)}°C — 严禁开舱或合闸`,
      lockedReasonEn: safeReentry
        ? null
        : `Safety Lockout: H2 = ${a2.h2Ppm.toFixed(0)} ppm (limit <50), T_max = ${a2.maxCellTempC.toFixed(1)}°C — DO NOT OPEN OR RE-ENERGIZE`,
    },
  ]
}

export function computeStationSnapshot(
  scenario: FaultScenarioId,
  tick: number,
  completedSopIds: ReadonlySet<string> = new Set()
): StationSnapshot {
  const telemetryById = {} as Record<EquipmentId, EquipmentTelemetry>
  let totalPowerKw = 0
  let socSum = 0
  let cabinCount = 0
  let maxStationTempC = 0
  let maxStationH2Ppm = 0
  let minInsulationKOhm = Number.POSITIVE_INFINITY
  let activeSeverity: OperationalSeverity = 'normal'
  let affectedEquipmentId: EquipmentId | null = null

  for (let i = 0; i < EQUIPMENT_LIST.length; i++) {
    const spec = EQUIPMENT_LIST[i]
    const id = spec.id
    const jitter = wave(tick, i + 1, 1)

    let severity: OperationalSeverity = 'normal'
    let socPct = +(68.4 - i * 0.45 + jitter * 0.18).toFixed(1)
    let sohPct = +(98.6 - (i % 4) * 0.15).toFixed(1)
    let powerKw =
      spec.kind === 'bess_cabin'
        ? Math.round(5850 + jitter * 45)
        : spec.kind === 'pcs_skid'
          ? Math.round(11700 + jitter * 90)
          : 0
    let voltageV = spec.kind === 'bess_cabin' ? +(1334.5 + jitter * 2.4).toFixed(1) : 35050
    let maxCellTempC = +(29.4 + (i % 3) * 0.5 + jitter * 0.22).toFixed(1)
    let minCellTempC = +(27.3 + (i % 3) * 0.4 + jitter * 0.18).toFixed(1)
    let insulationKOhm = Math.round(860 + jitter * 18)
    let coolantInletC = +(21.5 + jitter * 0.15).toFixed(1)
    let coolantDiffKPa = Math.round(118 + jitter * 3)
    let h2Ppm = Math.max(1, Math.round(3 + jitter * 1))
    let coPpm = Math.max(0, Math.round(2 + jitter * 1))
    let dcContactorClosed = true
    let acBreakerClosed = true
    let fireAgentReleased = false
    let activeAlarmCode: string | null = null
    let activeAlarmTextZh: string | null = null
    let activeAlarmTextEn: string | null = null

    if (scenario === 'THERMAL_GRADIENT' && id === 'BESS-A3') {
      severity = 'warning'
      affectedEquipmentId = 'BESS-A3'
      powerKw = 1450
      maxCellTempC = +(37.8 + Math.abs(jitter) * 0.4).toFixed(1)
      minCellTempC = 28.4
      coolantDiffKPa = 62
      activeAlarmCode = 'ALM-TMS-204'
      activeAlarmTextZh = '簇 #29 液冷支路压差偏低，电芯温差 ΔT = 9.4°C (>8.0°C)，已自动降额 50%'
      activeAlarmTextEn = 'Cluster #29 low coolant ΔP; cell ΔT = 9.4°C (>8.0°C); auto-derated 50%'
    } else if (scenario === 'THERMAL_GRADIENT' && id === 'PCS-TX-A2') {
      powerKw = 7300
    }

    if (scenario === 'INSULATION_LOW' && id === 'BESS-B2') {
      severity = 'alarm'
      affectedEquipmentId = 'BESS-B2'
      powerKw = 0
      insulationKOhm = 68
      dcContactorClosed = false
      activeAlarmCode = 'ALM-IMD-412'
      activeAlarmTextZh = '直流正母排对地绝缘 68 kΩ (51.1 Ω/V < 75 Ω/V)，簇接触器已分断闭锁'
      activeAlarmTextEn = 'DC+ earth insulation 68 kΩ (51.1 Ω/V < 75 Ω/V); DC contactors tripped & locked'
    } else if (scenario === 'INSULATION_LOW' && id === 'PCS-TX-B1') {
      severity = 'warning'
      powerKw = 5850
      activeAlarmCode = 'WRN-PCS-118'
      activeAlarmTextZh = '二号直流支路因绝缘故障解列，单支路半载运行'
      activeAlarmTextEn = 'DC Branch 2 isolated due to IMD trip; running half-load on Branch 1'
    }

    if (scenario === 'THERMAL_RUNAWAY') {
      if (id === 'BESS-A2') {
        severity = 'critical'
        affectedEquipmentId = 'BESS-A2'
        powerKw = 0
        maxCellTempC = +(138.6 + Math.abs(jitter) * 1.8).toFixed(1)
        minCellTempC = 31.2
        insulationKOhm = 42
        coolantDiffKPa = 0
        h2Ppm = 340 + Math.round(Math.abs(jitter) * 12)
        coPpm = 410 + Math.round(Math.abs(jitter) * 15)
        dcContactorClosed = false
        acBreakerClosed = false
        fireAgentReleased = true
        activeAlarmCode = 'CRIT-TR-999'
        activeAlarmTextZh = '热失控三级紧急联跳：#184 电芯 138.6°C，H2 340 ppm，全氟己酮已喷放'
        activeAlarmTextEn = 'LEVEL-3 THERMAL RUNAWAY TRIP: Cell #184 138.6°C, H2 340 ppm, FK-5-1-12 discharged'
      } else if (id === 'BESS-A1' || id === 'PCS-TX-A1') {
        severity = 'alarm'
        powerKw = 0
        dcContactorClosed = false
        acBreakerClosed = false
        activeAlarmCode = 'INT-QF01-TRIP'
        activeAlarmTextZh = '受 35kV 北一馈线 QF01 联跳保护隔离，液冷边界防护维持运行'
        activeAlarmTextEn = 'Isolated by 35kV North Feeder QF01 inter-trip; boundary cooling maintained'
      } else if (id === 'BESS-A3' || id === 'BESS-A4' || id === 'PCS-TX-A2') {
        severity = 'warning'
        powerKw = 0
        dcContactorClosed = false
        acBreakerClosed = false
        activeAlarmCode = 'INT-QF01-TRIP'
        activeAlarmTextZh = '受上游 35kV 北一馈线 QF01 86 闭锁跳闸解列隔离，站用辅电乙二醇液冷继续运行'
        activeAlarmTextEn = 'Isolated by upstream 35kV North Feeder QF01 86-lockout trip; auxiliary station-service glycol cooling remains active'
      } else if (id === 'FIRE-PUMP') {
        severity = 'alarm'
        fireAgentReleased = true
        activeAlarmCode = 'ACT-FIRE-FK5112'
        activeAlarmTextZh = 'A2 分区电磁阀已开启，全氟己酮主瓶组释放完毕，细水雾稳压泵运行中'
        activeAlarmTextEn = 'Zone A2 solenoid active; FK-5-1-12 discharged; high-pressure mist pump running'
      } else if (id === 'GIS-35KV') {
        severity = 'warning'
        activeAlarmCode = 'PRT-86-LOCKOUT'
        activeAlarmTextZh = '35kV 北一馈线 QF01 86 锁定继电器动作隔离整个北区 Zone A (0.0 MW)，南区 Zone B QF02 (~23.4 MW) 继续支撑 35kV 母线'
        activeAlarmTextEn = '35kV North Feeder QF01 86-lockout isolated entire North Zone A (0.0 MW); South Zone B QF02 (~23.4 MW) sustaining 35kV bus'
      }
    }

    const deltaTempC = +(maxCellTempC - minCellTempC).toFixed(1)
    const nominalDcV = EQUIPMENT_SPECS[id].kind === 'bess_cabin' ? voltageV : 1331.2
    const insulationOhmPerVolt = +(insulationKOhm * 1000 / nominalDcV).toFixed(1)
    const currentA = voltageV > 0 ? +(powerKw * 1000 / voltageV).toFixed(1) : 0

    telemetryById[id] = {
      id,
      kind: spec.kind,
      severity,
      socPct: spec.kind === 'bess_cabin' ? socPct : 0,
      sohPct: spec.kind === 'bess_cabin' ? sohPct : 100,
      powerKw,
      voltageV,
      currentA,
      maxCellTempC,
      minCellTempC,
      deltaTempC,
      insulationKOhm,
      insulationOhmPerVolt,
      coolantInletC,
      coolantDiffKPa,
      h2Ppm,
      coPpm,
      dcContactorClosed,
      acBreakerClosed,
      fireAgentReleased,
      activeAlarmCode,
      activeAlarmTextZh,
      activeAlarmTextEn,
    }

    if (spec.kind === 'bess_cabin') {
      totalPowerKw += powerKw
      socSum += socPct
      cabinCount++
      maxStationTempC = Math.max(maxStationTempC, maxCellTempC)
      maxStationH2Ppm = Math.max(maxStationH2Ppm, h2Ppm)
      minInsulationKOhm = Math.min(minInsulationKOhm, insulationKOhm)
    }
  }

  if (scenario === 'THERMAL_RUNAWAY') activeSeverity = 'critical'
  else if (scenario === 'INSULATION_LOW') activeSeverity = 'alarm'
  else if (scenario === 'THERMAL_GRADIENT') activeSeverity = 'warning'

  return {
    scenario,
    tick,
    timestampIso: new Date().toISOString(),
    totalActivePowerMw: +(totalPowerKw / 1000).toFixed(2),
    averageSocPct: +(socSum / Math.max(1, cabinCount)).toFixed(1),
    gridFrequencyHz: +(50.0 + wave(tick, 9, 0.015)).toFixed(3),
    busVoltageKv: +(35.12 + wave(tick, 4, 0.04)).toFixed(2),
    maxStationTempC,
    maxStationH2Ppm,
    minInsulationKOhm,
    activeSeverity,
    affectedEquipmentId,
    telemetryById,
    protectionTimeline: buildProtectionTimeline(scenario),
    sopChecklist: buildSopChecklist(scenario, completedSopIds, telemetryById),
  }
}
