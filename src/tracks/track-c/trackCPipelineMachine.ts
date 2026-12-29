import type {
  CameraWaypointId,
  ClimatePresetId,
  EquipmentId,
  FaultScenarioId,
  RenderStyleMode,
} from '../../domain/types'

export type PipelineStageId = 1 | 2 | 3

export const REEL_DURATION_SEC = 30
export const DEFAULT_MCP_TOOL_COUNT = 39

export interface McpTraceStep {
  id: string
  callRangeLabel: string
  cumulativeCalls: number
  toolName: string
  durationMs: number
  argsSummary: string
  resultSummary: string
  status: 'ok'
}

export const AGENT_ENGINEERING_PROMPT =
  'Build a 50MW / 100MWh grid-scale liquid-cooled LFP BESS substation compliant with GB 51048 and NFPA 855: two 50.00MWh fire compartments (9.16m break), 8x 12.50MWh twin liquid-cooled blocks, 4x 12.5MW PCS + 35kV step-up skids, 35kV GIS control building, FK-5-1-12 fire pump house, and 4.5m perimeter ring fire lane.'

export const MCP_TRACE_STEPS: readonly McpTraceStep[] = [
  {
    id: 'bootstrap',
    callRangeLabel: '#01-05',
    cumulativeCalls: 5,
    toolName: 'create_project -> clear_scene -> apply_patch',
    durationMs: 131,
    argsSummary: 'sitePolygon: [-30,-23]..[30,23] (60m x 46m)',
    resultSummary: 'bound project 663a4a63cee9 · ground level ready',
    status: 'ok',
  },
  {
    id: 'brief',
    callRangeLabel: '#06',
    cumulativeCalls: 6,
    toolName: 'design_brief',
    durationMs: 15,
    argsSummary: 'source: "open" · 9 axes · 8 dressing layers',
    resultSummary: 'procedural mode unlocked · NFPA 855 brief recorded',
    status: 'ok',
  },
  {
    id: 'validate',
    callRangeLabel: '#07-09',
    cumulativeCalls: 9,
    toolName: 'validate_design x3',
    durationMs: 67,
    argsSummary: '12.50MWh Twin Block · 12.5MW PCS Skid · 7.5m CCTV Mast',
    resultSummary: 'valid: true · triangle budget <= 2,400 tris/asset',
    status: 'ok',
  },
  {
    id: 'fence',
    callRangeLabel: '#10',
    cumulativeCalls: 10,
    toolName: 'add_fence',
    durationMs: 13,
    argsSummary: 'style: "slat" · 52m x 38m closed compound · h=2.4m',
    resultSummary: '4 perimeter security fence segments created',
    status: 'ok',
  },
  {
    id: 'rooms',
    callRangeLabel: '#11-13',
    cumulativeCalls: 13,
    toolName: 'create_room x3',
    durationMs: 162,
    argsSummary: '4.5m Fire Lane Yard · 35kV GIS Hall · FK-5-1-12 Pump Room',
    resultSummary: '3 zones · 8 fire-rated walls · 3 doors · 3 windows',
    status: 'ok',
  },
  {
    id: 'finishes',
    callRangeLabel: '#14-18',
    cumulativeCalls: 18,
    toolName: 'create_roof -> paint -> set_zone_intent x3',
    durationMs: 131,
    argsSummary: 'flat parapet roof · precast concrete & epoxy slabs',
    resultSummary: '2 roof segments + dielectric yard materials applied',
    status: 'ok',
  },
  {
    id: 'cabins',
    callRangeLabel: '#19-26',
    cumulativeCalls: 26,
    toolName: 'place_design x8 (BESS-A1..B4)',
    durationMs: 733,
    argsSummary: '8x 12.50MWh twin LFP blocks · 4.04m end / 9.16m zone break',
    resultSummary: '50.00MWh North + 50.00MWh South array seated',
    status: 'ok',
  },
  {
    id: 'skids_masts',
    callRangeLabel: '#27-34',
    cumulativeCalls: 34,
    toolName: 'place_design x8 (4x PCS-TX + 4x 7.5m Masts)',
    durationMs: 333,
    argsSummary: '4x 12.5MW PCS+35kV skids (6.07m clearance) + 4 masts',
    resultSummary: '16/16 procedural industrial items placed on grade',
    status: 'ok',
  },
  {
    id: 'verify_export',
    callRangeLabel: '#35-39',
    cumulativeCalls: 39,
    toolName: 'verify_scene -> check_collisions -> save_scene',
    durationMs: 215,
    argsSummary: 'rotation-aware-plan-aabb · export_json · checkpoint v1',
    resultSummary: '0 issues · 0 AABB collisions · 51 scene nodes saved',
    status: 'ok',
  },
]

export interface ReelTimelineFrame {
  elapsedSec: number
  progressPct: number
  timecodeLabel: string
  stage: PipelineStageId
  stageHeadline: string
  renderStyle: RenderStyleMode
  climate: ClimatePresetId
  cameraWaypoint: CameraWaypointId
  curtainPct: number
  faultScenario: FaultScenarioId
  selectedEquipmentId: EquipmentId | null
  visibleMcpCalls: number
  visibleTraceSteps: number
  mcpVerifiedZeroIssues: boolean
  tripBannerActive: boolean
  activeCascadeCount: number
}

export function clampCurtainPct(pct: number): number {
  if (!Number.isFinite(pct)) return 50
  return Math.min(92, Math.max(8, +pct.toFixed(2)))
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0')
}

export function formatReelTimecode(
  elapsedSec: number,
  durationSec: number = REEL_DURATION_SEC
): string {
  const clamped = Math.min(durationSec, Math.max(0, elapsedSec))
  const sec = Math.floor(clamped + 1e-6)
  const mins = Math.floor(sec / 60)
  const remSec = sec % 60
  const totalMins = Math.floor(durationSec / 60)
  const totalRemSec = Math.floor(durationSec % 60)
  return `${pad2(mins)}:${pad2(remSec)} / ${pad2(totalMins)}:${pad2(totalRemSec)}`
}

export function shouldAutoplayReel(search: string): boolean {
  const normalized = search.startsWith('?') ? search : `?${search}`
  const params = new URLSearchParams(normalized)
  const raw = params.get('autoplay')
  return raw === '1' || raw === 'true'
}

export function parseInitialReelTime(search: string): number | null {
  const normalized = search.startsWith('?') ? search : `?${search}`
  const params = new URLSearchParams(normalized)
  const raw = params.get('reelTime')
  if (raw === null || raw.trim() === '') return null
  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) return null
  return Math.min(REEL_DURATION_SEC, Math.max(0, parsed))
}

function cosineEase(unitProgress: number): number {
  const u = Math.min(1, Math.max(0, unitProgress))
  return 0.5 * (1 - Math.cos(Math.PI * u))
}

export function evaluateReelTimeline(
  rawElapsedSec: number,
  mcpToolCount: number = DEFAULT_MCP_TOOL_COUNT
): ReelTimelineFrame {
  const totalCalls = Math.max(1, mcpToolCount)
  const elapsedSec = Math.min(REEL_DURATION_SEC, Math.max(0, rawElapsedSec))
  const progressPct = +((elapsedSec / REEL_DURATION_SEC) * 100).toFixed(2)
  const timecodeLabel = formatReelTimecode(elapsedSec, REEL_DURATION_SEC)

  if (elapsedSec < 9) {
    const callProgress = Math.min(1, elapsedSec / 7.8)
    const visibleMcpCalls = Math.max(
      1,
      Math.min(totalCalls, Math.round(1 + callProgress * (totalCalls - 1)))
    )
    const visibleTraceSteps = Math.max(
      1,
      MCP_TRACE_STEPS.filter(
        (step, idx) => idx === 0 || (step.cumulativeCalls / DEFAULT_MCP_TOOL_COUNT) * totalCalls <= visibleMcpCalls
      ).length
    )
    const cameraWaypoint: CameraWaypointId = elapsedSec < 4.5 ? 'overview' : 'zoneA'
    return {
      elapsedSec,
      progressPct,
      timecodeLabel,
      stage: 1,
      stageHeadline: 'Stage 1 · Coding Agent -> Pascal MCP Whitebox',
      renderStyle: 'whitebox',
      climate: 'desert',
      cameraWaypoint,
      curtainPct: 50,
      faultScenario: 'NONE',
      selectedEquipmentId: null,
      visibleMcpCalls,
      visibleTraceSteps,
      mcpVerifiedZeroIssues: visibleMcpCalls >= totalCalls,
      tripBannerActive: false,
      activeCascadeCount: 0,
    }
  }

  if (elapsedSec < 19) {
    const inDesertSweep = elapsedSec < 14
    const climate: ClimatePresetId = inDesertSweep ? 'desert' : 'rainyNight'
    const rawCurtain = inDesertSweep
      ? 15 + 70 * cosineEase((elapsedSec - 9) / 5)
      : 85 - 70 * cosineEase((elapsedSec - 14) / 5)
    const curtainPct = +rawCurtain.toFixed(2)

    return {
      elapsedSec,
      progressPct,
      timecodeLabel,
      stage: 2,
      stageHeadline:
        climate === 'desert'
          ? 'Stage 2 · Pascal Max Studio (Desert 48°C Golden Hour)'
          : 'Stage 2 · Pascal Max Studio (Nordic Rainy Night Floodlit)',
      renderStyle: 'showroom',
      climate,
      cameraWaypoint: 'overview',
      curtainPct,
      faultScenario: 'NONE',
      selectedEquipmentId: null,
      visibleMcpCalls: totalCalls,
      visibleTraceSteps: MCP_TRACE_STEPS.length,
      mcpVerifiedZeroIssues: true,
      tripBannerActive: false,
      activeCascadeCount: 0,
    }
  }

  const faultTriggered = elapsedSec >= 21
  const faultScenario: FaultScenarioId = faultTriggered ? 'THERMAL_RUNAWAY' : 'NONE'
  const sinceFaultSec = faultTriggered ? elapsedSec - 21 : -1

  let activeCascadeCount = 0
  if (faultTriggered) {
    if (sinceFaultSec >= 1.6) activeCascadeCount = 5
    else if (sinceFaultSec >= 1.1) activeCascadeCount = 4
    else if (sinceFaultSec >= 0.7) activeCascadeCount = 3
    else if (sinceFaultSec >= 0.35) activeCascadeCount = 2
    else activeCascadeCount = 1
  }

  return {
    elapsedSec,
    progressPct,
    timecodeLabel,
    stage: 3,
    stageHeadline: faultTriggered
      ? 'Stage 3 · CRIT-TR-999 BESS-A2 Thermal Runaway Isolation'
      : 'Stage 3 · Live IEC-61850 Engineering Digital Twin',
    renderStyle: 'engineering',
    climate: 'desert',
    cameraWaypoint: 'cabinCloseup',
    curtainPct: 15,
    faultScenario,
    selectedEquipmentId: 'BESS-A2',
    visibleMcpCalls: totalCalls,
    visibleTraceSteps: MCP_TRACE_STEPS.length,
    mcpVerifiedZeroIssues: true,
    tripBannerActive: faultTriggered,
    activeCascadeCount,
  }
}
