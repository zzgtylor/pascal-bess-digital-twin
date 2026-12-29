import { useEffect, useMemo, useReducer } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  Download,
  Eye,
  FastForward,
  Flame,
  Gauge,
  Lock,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Ruler,
  ShieldAlert,
  ShieldCheck,
  SkipForward,
  Thermometer,
  Unlock,
  Wind,
  Zap,
} from 'lucide-react'
import { SceneCanvas3D } from '../../components/SceneCanvas3D'
import { CAMERA_WAYPOINTS, EQUIPMENT_SPECS } from '../../domain/stationData'
import type {
  CameraWaypointId,
  EquipmentId,
  OperationalSeverity,
  ParsedPascalScene,
  SopChecklistItem,
} from '../../domain/types'
import {
  buildFaultDrillReportMarkdown,
  createInitialTrackAState,
  deriveReplayStepSnapshot,
  evaluateTrackASnapshot,
  formatHoldoutMmSs,
  getClearanceAuditRows,
  HOLDOUT_REQUIRED_SEC,
  projectSnapshotForReplay,
  SCENARIO_ORDER,
  SCENARIO_PRESETS,
  SLD_FEEDER_TOPOLOGY,
  STATION_CAPACITY_SUMMARY,
  type TrackAEvaluatedSnapshot,
  type TrackAState,
  trackAReducer,
} from './trackAEngine'

const WAYPOINT_ORDER: CameraWaypointId[] = [
  'overview',
  'zoneA',
  'cabinCloseup',
  'pcsSkid',
  'gisControl',
  'fireLane',
]

function severityBadgeClass(severity: OperationalSeverity): string {
  switch (severity) {
    case 'critical':
      return 'bg-red-950/90 text-red-200 border-red-500/80'
    case 'alarm':
      return 'bg-orange-950/90 text-orange-200 border-orange-500/80'
    case 'warning':
      return 'bg-amber-950/90 text-amber-200 border-amber-500/80'
    default:
      return 'bg-emerald-950/80 text-emerald-200 border-emerald-500/60'
  }
}

function severityDotClass(severity: OperationalSeverity): string {
  switch (severity) {
    case 'critical':
      return 'bg-red-400 animate-ping'
    case 'alarm':
      return 'bg-orange-400 animate-pulse'
    case 'warning':
      return 'bg-amber-400'
    default:
      return 'bg-emerald-400'
  }
}

function phaseBadge(phase: SopChecklistItem['phase']): { label: string; cls: string } {
  switch (phase) {
    case 'auto_interlock':
      return {
        label: 'AUTO INTERLOCK',
        cls: 'bg-sky-950/90 text-sky-300 border-sky-500/50',
      }
    case 'operator_verify':
      return {
        label: 'OPERATOR VERIFY',
        cls: 'bg-amber-950/90 text-amber-200 border-amber-500/50',
      }
    case 'reset_gate':
      return {
        label: 'HARDWARE RESET GATE',
        cls: 'bg-rose-950/90 text-rose-200 border-rose-500/60',
      }
  }
}

function downloadFaultDrillReport(state: TrackAState, snapshot: TrackAEvaluatedSnapshot) {
  const markdown = buildFaultDrillReportMarkdown(state, snapshot)
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  const safeStamp = snapshot.timestampIso.replace(/[:.]/g, '-')
  anchor.href = url
  anchor.download = `bess-fault-drill-${state.scenario.toLowerCase()}-${safeStamp}.md`
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export function TrackAEngineeringView({ sceneData }: { sceneData: ParsedPascalScene }) {
  const [state, dispatch] = useReducer(trackAReducer, undefined, createInitialTrackAState)

  useEffect(() => {
    if (!state.isRunning) return
    const timer = window.setInterval(() => {
      dispatch({ type: 'TICK' })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [state.isRunning])

  const snapshot = useMemo(
    () =>
      evaluateTrackASnapshot({
        scenario: state.scenario,
        tick: state.tick,
        completedSopIds: state.completedSopIds,
        fieldPurgeActive: state.fieldPurgeActive,
        holdoutElapsedSec: state.holdoutElapsedSec,
      }),
    [
      state.scenario,
      state.tick,
      state.completedSopIds,
      state.fieldPurgeActive,
      state.holdoutElapsedSec,
    ]
  )

  const clearanceRows = useMemo(() => getClearanceAuditRows(), [])

  const activeReplaySnapshot = useMemo(
    () =>
      state.replayStepIndex !== null
        ? deriveReplayStepSnapshot(state.scenario, state.replayStepIndex)
        : null,
    [state.scenario, state.replayStepIndex]
  )

  const viewSnapshot = useMemo(
    () => projectSnapshotForReplay(snapshot, activeReplaySnapshot),
    [snapshot, activeReplaySnapshot]
  )

  const inspectedId: EquipmentId =
    state.selectedId ?? viewSnapshot.affectedEquipmentId ?? 'GIS-35KV'
  const inspectedSpec = EQUIPMENT_SPECS[inspectedId]
  const inspectedTel = viewSnapshot.telemetryById[inspectedId]
  const activePreset = SCENARIO_PRESETS[state.scenario]
  const holdoutPct = Math.min(
    100,
    Math.round((state.holdoutElapsedSec / HOLDOUT_REQUIRED_SEC) * 100)
  )

  return (
    <div className="h-full min-h-[680px] w-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      <header className="shrink-0 border-b border-slate-800 bg-slate-950/95 px-3 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex items-center gap-2 rounded border px-2.5 py-1 text-xs font-mono font-semibold ${severityBadgeClass(
                snapshot.activeSeverity
              )}`}
            >
              <span className="relative flex h-2 w-2">
                <span
                  className={`inline-flex h-full w-full rounded-full ${severityDotClass(
                    snapshot.activeSeverity
                  )}`}
                />
              </span>
              <span>SCADA · {snapshot.activeSeverity.toUpperCase()}</span>
            </div>

            <div className="hidden xl:flex flex-col">
              <span className="text-xs font-semibold text-slate-100 tracking-tight">
                50MW / 100MWh 液冷储能电站工程安全与应急 SOP 数字孪生
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {STATION_CAPACITY_SUMMARY.headerArchitectureSubtitle} · {sceneData.nodeCount} BIM Nodes
              </span>
            </div>

            <div className="flex items-center gap-1 rounded border border-slate-800 bg-slate-900/90 px-2 py-1">
              <Radio className="h-3.5 w-3.5 text-cyan-400" />
              <span className="font-mono text-[11px] text-slate-300">
                1Hz T+{String(state.tick).padStart(4, '0')}s
              </span>
              <button
                type="button"
                onClick={() => dispatch({ type: 'TOGGLE_CLOCK' })}
                className="ml-1 inline-flex items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 px-1.5 py-0.5 text-[10px] font-mono text-slate-100 cursor-pointer"
                title={state.isRunning ? 'Pause 1Hz Simulation Clock' : 'Resume 1Hz Simulation Clock'}
              >
                {state.isRunning ? (
                  <>
                    <Pause className="h-3 w-3 text-amber-300" />
                    <span>PAUSE</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 text-emerald-300" />
                    <span>RESUME</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'TICK' })}
                className="inline-flex items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 px-1.5 py-0.5 text-[10px] font-mono text-cyan-200 cursor-pointer"
                title="Advance 1 Simulation Tick Deterministically"
              >
                <SkipForward className="h-3 w-3" />
                <span>STEP +1s</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 flex-1 min-w-[320px] max-w-4xl">
            <div className="rounded border border-slate-800 bg-slate-900/80 px-2 py-1">
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <Zap className="h-3 w-3 text-cyan-400" />
                <span>Total Power</span>
              </div>
              <div className="font-mono text-xs font-bold text-cyan-200">
                {viewSnapshot.totalActivePowerMw.toFixed(2)} <span className="text-[10px] font-normal">MW</span>
              </div>
            </div>

            <div className="rounded border border-slate-800 bg-slate-900/80 px-2 py-1">
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <Gauge className="h-3 w-3 text-emerald-400" />
                <span>Avg SOC</span>
              </div>
              <div className="font-mono text-xs font-bold text-emerald-200">
                {snapshot.averageSocPct.toFixed(1)} <span className="text-[10px] font-normal">%</span>
              </div>
            </div>

            <div className="rounded border border-slate-800 bg-slate-900/80 px-2 py-1">
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <Activity className="h-3 w-3 text-sky-400" />
                <span>35kV Bus</span>
              </div>
              <div className="font-mono text-xs font-bold text-slate-100">
                {snapshot.busVoltageKv.toFixed(2)} <span className="text-[10px] font-normal">kV</span>
              </div>
            </div>

            <div className="rounded border border-slate-800 bg-slate-900/80 px-2 py-1">
              <div className="text-[10px] text-slate-400">Grid Freq</div>
              <div className="font-mono text-xs font-bold text-slate-100">
                {snapshot.gridFrequencyHz.toFixed(3)} <span className="text-[10px] font-normal">Hz</span>
              </div>
            </div>

            <div
              className={`rounded border px-2 py-1 ${
                snapshot.maxStationTempC >= 60
                  ? 'border-red-500/80 bg-red-950/50'
                  : snapshot.maxStationTempC >= 36
                    ? 'border-amber-500/70 bg-amber-950/40'
                    : 'border-slate-800 bg-slate-900/80'
              }`}
            >
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <Thermometer className="h-3 w-3 text-amber-400" />
                <span>Max Cell T</span>
              </div>
              <div className="font-mono text-xs font-bold text-slate-100">
                {snapshot.maxStationTempC.toFixed(1)} <span className="text-[10px] font-normal">°C</span>
              </div>
            </div>

            <div
              className={`rounded border px-2 py-1 ${
                snapshot.minInsulationOhmPerVolt < 100
                  ? 'border-orange-500/80 bg-orange-950/50'
                  : 'border-slate-800 bg-slate-900/80'
              }`}
            >
              <div className="text-[10px] text-slate-400">Min DC R_iso</div>
              <div className="font-mono text-[11px] font-bold text-slate-100 leading-tight">
                {snapshot.minInsulationKOhm}kΩ{' '}
                <span className="text-[10px] text-slate-300">
                  ({snapshot.minInsulationOhmPerVolt.toFixed(1)}Ω/V)
                </span>
              </div>
            </div>

            <div
              className={`rounded border px-2 py-1 ${
                snapshot.maxStationH2Ppm >= 50
                  ? 'border-red-500/80 bg-red-950/60'
                  : 'border-slate-800 bg-slate-900/80'
              }`}
            >
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <Flame className="h-3 w-3 text-rose-400" />
                <span>Max H2</span>
              </div>
              <div className="font-mono text-xs font-bold text-slate-100">
                {snapshot.maxStationH2Ppm} <span className="text-[10px] font-normal">ppm</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-12">
        <aside className="col-span-12 lg:col-span-3 flex flex-col min-h-0 border-r border-slate-800 bg-slate-950">
          <div className="shrink-0 border-b border-slate-800 px-3 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-xs font-semibold text-slate-100">
                电气一次主接线矩阵 (35kV SLD &amp; Matrix)
              </h2>
              <p className="text-[10px] text-cyan-300/90 font-mono truncate">
                {STATION_CAPACITY_SUMMARY.sldSubtitle}
              </p>
              <p className="text-[9px] text-slate-400 font-mono">
                Zone A 50.00MWh + Zone B 50.00MWh ≤ GB 51048 50MWh/Zone
              </p>
            </div>
            <span className="shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-300">
              {inspectedId}
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-1.5">
              {(['GIS-35KV', 'FIRE-PUMP'] as const).map((id) => {
                const tel = viewSnapshot.telemetryById[id]
                const selected = inspectedId === id
                const isGis = id === 'GIS-35KV'
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => dispatch({ type: 'SELECT_EQUIPMENT', id, flyCamera: true })}
                    className={`text-left rounded border p-2 transition cursor-pointer ${
                      selected
                        ? 'border-sky-400 bg-sky-950/40'
                        : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold text-slate-100">{id}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded text-[9px] font-mono border ${severityBadgeClass(
                          tel.severity
                        )}`}
                      >
                        {tel.severity.toUpperCase()}
                      </span>
                    </div>
                    {isGis ? (
                      <div className="mt-1.5 space-y-0.5 font-mono text-[10px]">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">QF01 (Zone A)</span>
                          <span
                            className={
                              viewSnapshot.gisBreakers.qf01Closed ? 'text-emerald-300' : 'text-red-300 font-bold'
                            }
                          >
                            {viewSnapshot.gisBreakers.qf01Closed ? 'CLOSED' : 'TRIP 86L'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">QF02 (Zone B)</span>
                          <span className="text-emerald-300">CLOSED</span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-1.5 space-y-0.5 font-mono text-[10px]">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">FK-5-1-12</span>
                          <span
                            className={
                              viewSnapshot.fireSystem.fk5112Released
                                ? 'text-rose-300 font-bold'
                                : 'text-emerald-300'
                            }
                          >
                            {viewSnapshot.fireSystem.fk5112Released ? 'RELEASED' : 'STANDBY'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Water Mist</span>
                          <span
                            className={
                              viewSnapshot.fireSystem.waterMistActive ? 'text-cyan-300 font-bold' : 'text-slate-300'
                            }
                          >
                            {viewSnapshot.fireSystem.waterMistActive ? '12MPa ON' : 'READY'}
                          </span>
                        </div>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>

            {SLD_FEEDER_TOPOLOGY.map((feeder) => {
              const feederClosed =
                feeder.feederId === 'QF01'
                  ? viewSnapshot.gisBreakers.qf01Closed
                  : viewSnapshot.gisBreakers.qf02Closed
              const feederMw =
                feeder.feederId === 'QF01'
                  ? viewSnapshot.gisBreakers.northFeederMw
                  : viewSnapshot.gisBreakers.southFeederMw
              return (
                <div
                  key={feeder.feederId}
                  className="rounded border border-slate-800/90 bg-slate-900/40 p-2 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-semibold text-slate-300">{feeder.feederTitleZh}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded border ${
                        feederClosed
                          ? 'border-cyan-500/40 bg-cyan-950/50 text-cyan-200'
                          : 'border-red-500/60 bg-red-950/70 text-red-200'
                      }`}
                    >
                      {feeder.feederId} {feederClosed ? `${feederMw.toFixed(1)}MW` : 'ISOLATED'}
                    </span>
                  </div>

                  {feeder.branches.map((branch) => {
                    const pcsTel = viewSnapshot.telemetryById[branch.pcsId]
                    const pcsSel = inspectedId === branch.pcsId
                    return (
                      <div
                        key={branch.pcsId}
                        className="rounded border border-slate-800/80 bg-slate-950/70 p-1.5 space-y-1.5"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            dispatch({
                              type: 'SELECT_EQUIPMENT',
                              id: branch.pcsId,
                              flyCamera: true,
                            })
                          }
                          className={`w-full flex items-center justify-between rounded border px-2 py-1 text-left font-mono text-[11px] transition cursor-pointer ${
                            pcsSel
                              ? 'border-sky-400 bg-sky-950/50 text-sky-100'
                              : 'border-slate-800 bg-slate-900/80 text-slate-200 hover:border-slate-700'
                          }`}
                        >
                          <span className="font-semibold">{branch.pcsId}</span>
                          <span className="text-[10px] text-slate-300">
                            {(pcsTel.powerKw / 1000).toFixed(2)} MW ·{' '}
                            <span
                              className={
                                pcsTel.acBreakerClosed ? 'text-emerald-300' : 'text-red-300'
                              }
                            >
                              AC {pcsTel.acBreakerClosed ? 'ON' : 'TRIP'}
                            </span>
                          </span>
                        </button>

                        <div className="grid grid-cols-2 gap-1.5 pl-2 border-l-2 border-slate-800">
                          {branch.cabinIds.map((cabinId) => {
                            const cTel = viewSnapshot.telemetryById[cabinId]
                            const cSel = inspectedId === cabinId
                            return (
                              <button
                                key={cabinId}
                                type="button"
                                onClick={() =>
                                  dispatch({
                                    type: 'SELECT_EQUIPMENT',
                                    id: cabinId,
                                    flyCamera: true,
                                  })
                                }
                                className={`rounded border p-1.5 text-left transition cursor-pointer ${
                                  cSel
                                    ? 'border-sky-400 bg-sky-950/50'
                                    : cTel.severity === 'critical'
                                      ? 'border-red-500/80 bg-red-950/40'
                                      : cTel.severity === 'alarm'
                                        ? 'border-orange-500/80 bg-orange-950/35'
                                        : cTel.severity === 'warning'
                                          ? 'border-amber-500/70 bg-amber-950/30'
                                          : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                                }`}
                              >
                                <div className="flex items-center justify-between font-mono text-[10px]">
                                  <span className="font-bold text-slate-100">{cabinId}</span>
                                  <span
                                    className={
                                      cTel.dcContactorClosed ? 'text-emerald-300' : 'text-red-300 font-bold'
                                    }
                                  >
                                    {cTel.dcContactorClosed ? 'KM:ON' : 'KM:OPEN'}
                                  </span>
                                </div>
                                <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-slate-300">
                                  <span>{cTel.socPct.toFixed(0)}%</span>
                                  <span>{cTel.maxCellTempC.toFixed(1)}°C</span>
                                  <span>{(cTel.powerKw / 1000).toFixed(1)}MW</span>
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>

          <div className="shrink-0 border-t border-slate-800 bg-slate-900/75 p-2.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5 text-sky-400" />
                  <span className="font-mono text-xs font-bold text-slate-100">
                    {inspectedSpec.id}
                  </span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[9px] font-mono border ${severityBadgeClass(
                      inspectedTel.severity
                    )}`}
                  >
                    {inspectedTel.severity.toUpperCase()}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 font-medium leading-snug mt-0.5">
                  {inspectedSpec.labelZh}
                </div>
              </div>
              <span className="font-mono text-[10px] text-slate-400 shrink-0">
                {inspectedSpec.fireZone}
              </span>
            </div>

            {inspectedTel.activeAlarmTextZh && (
              <div className="rounded border border-amber-500/50 bg-amber-950/40 px-2 py-1 text-[10px] text-amber-200 leading-snug">
                <span className="font-mono font-bold mr-1">[{inspectedTel.activeAlarmCode}]</span>
                {inspectedTel.activeAlarmTextZh}
              </div>
            )}

            <div className="grid grid-cols-2 gap-x-2.5 gap-y-1 font-mono text-[10px] bg-slate-950/80 rounded border border-slate-800 p-2">
              <div className="flex justify-between">
                <span className="text-slate-400">SOC / SOH</span>
                <span className="text-slate-100">
                  {inspectedTel.socPct.toFixed(1)}% / {inspectedTel.sohPct.toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Power</span>
                <span className="text-cyan-200">{inspectedTel.powerKw.toLocaleString()} kW</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">U / I</span>
                <span className="text-slate-100">
                  {inspectedTel.voltageV.toFixed(1)}V / {inspectedTel.currentA.toFixed(0)}A
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">T_max / T_min</span>
                <span className="text-slate-100">
                  {inspectedTel.maxCellTempC.toFixed(1)} / {inspectedTel.minCellTempC.toFixed(1)}°C
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Cell ΔT</span>
                <span
                  className={
                    inspectedTel.deltaTempC >= 8
                      ? 'text-amber-300 font-bold'
                      : 'text-emerald-300'
                  }
                >
                  {inspectedTel.deltaTempC.toFixed(1)} °C
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">R_iso</span>
                <span
                  className={
                    inspectedTel.insulationOhmPerVolt < 100
                      ? 'text-orange-300 font-bold'
                      : 'text-slate-100'
                  }
                >
                  {inspectedTel.insulationKOhm}kΩ ({inspectedTel.insulationOhmPerVolt.toFixed(1)}Ω/V)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Coolant T / ΔP</span>
                <span className="text-slate-100">
                  {inspectedTel.coolantInletC.toFixed(1)}°C / {inspectedTel.coolantDiffKPa}kPa
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">H2 / CO Gas</span>
                <span
                  className={
                    inspectedTel.h2Ppm >= 50 ? 'text-red-300 font-bold' : 'text-slate-100'
                  }
                >
                  {inspectedTel.h2Ppm} / {inspectedTel.coPpm} ppm
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">DC Contactor</span>
                <span
                  className={
                    inspectedTel.dcContactorClosed ? 'text-emerald-300' : 'text-red-300 font-bold'
                  }
                >
                  {inspectedTel.dcContactorClosed ? 'CLOSED' : 'OPEN (LOCKED)'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">AC Breaker</span>
                <span
                  className={
                    inspectedTel.acBreakerClosed ? 'text-emerald-300' : 'text-red-300 font-bold'
                  }
                >
                  {inspectedTel.acBreakerClosed ? 'CLOSED' : 'TRIPPED'}
                </span>
              </div>
            </div>
          </div>
        </aside>

        <main className="col-span-12 lg:col-span-5 flex flex-col min-h-0 bg-[#060d1a]">
          <div className="shrink-0 border-b border-slate-800 bg-slate-950/95 p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                <span>故障注入与现场排风消缺试验台 (Fault Injection &amp; Field Recovery Bench)</span>
              </span>
              <span className="font-mono text-[10px] text-slate-400">{activePreset.badgeCode}</span>
            </div>

            <div className="grid grid-cols-2 xl:grid-cols-4 gap-1.5">
              {SCENARIO_ORDER.map((id) => {
                const preset = SCENARIO_PRESETS[id]
                const active = state.scenario === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => dispatch({ type: 'INJECT_SCENARIO', scenario: id })}
                    className={`rounded border p-1.5 text-left transition cursor-pointer ${
                      active
                        ? id === 'THERMAL_RUNAWAY'
                          ? 'border-red-400 bg-red-950/70 text-red-100'
                          : id === 'INSULATION_LOW'
                            ? 'border-orange-400 bg-orange-950/70 text-orange-100'
                            : id === 'THERMAL_GRADIENT'
                              ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                              : 'border-emerald-400 bg-emerald-950/60 text-emerald-100'
                        : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-mono text-[10px] font-bold truncate">{id}</div>
                    <div className="text-[11px] font-medium leading-tight mt-0.5 truncate">
                      {preset.titleZh}
                    </div>
                    <div className="font-mono text-[9px] text-slate-400 truncate mt-0.5">
                      {preset.thresholdTag}
                    </div>
                  </button>
                )
              })}
            </div>

            {state.scenario !== 'NONE' && (
              <div
                className={`rounded border p-2 space-y-2 ${
                  snapshot.fieldPurgeActive
                    ? 'border-emerald-500/70 bg-emerald-950/35'
                    : 'border-rose-500/60 bg-rose-950/30'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                      <Wind className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                      <span className="text-slate-100">{activePreset.purgeActionDetailZh}</span>
                    </div>
                    <div className="font-mono text-[10px] text-slate-300">
                      Permissive Targets: H2 &lt; 25 ppm · R_iso &gt; 650 kΩ · ΔT &lt; 2.5°C |{' '}
                      <span
                        className={
                          snapshot.resetGateUnlocked
                            ? 'text-emerald-300 font-bold'
                            : 'text-rose-300 font-bold'
                        }
                      >
                        {snapshot.resetGateUnlocked
                          ? 'RESET GATE UNLOCKED'
                          : 'HARDWARE INTERLOCK ACTIVE'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'TOGGLE_FIELD_PURGE' })}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-[11px] font-mono font-semibold transition cursor-pointer ${
                      snapshot.fieldPurgeActive
                        ? 'border-emerald-400 bg-emerald-900/70 text-emerald-100 hover:bg-emerald-900'
                        : 'border-cyan-400 bg-cyan-950/90 text-cyan-100 hover:bg-cyan-900/80'
                    }`}
                  >
                    {snapshot.fieldPurgeActive ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>恢复故障现场态 (Revert Purge)</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3.5 w-3.5" />
                        <span>Simulate Field Purge &amp; Fault Clearance</span>
                      </>
                    )}
                  </button>
                </div>

                {state.scenario === 'THERMAL_RUNAWAY' && snapshot.fieldPurgeActive && (
                  <div className="rounded border border-cyan-500/50 bg-slate-950/85 p-2 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-mono text-[10px]">
                        <Clock className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                        <span className="font-semibold text-slate-200">
                          30-MIN CONTINUOUS SAFETY HOLDOUT
                        </span>
                        <span
                          className={`px-1.5 py-0.2 rounded border font-bold ${
                            snapshot.holdoutComplete
                              ? 'border-emerald-500/70 bg-emerald-950 text-emerald-200'
                              : 'border-amber-500/70 bg-amber-950 text-amber-200'
                          }`}
                        >
                          {formatHoldoutMmSs(state.holdoutElapsedSec)} / 30:00
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={snapshot.holdoutComplete}
                        onClick={() => dispatch({ type: 'FAST_FORWARD_HOLDOUT' })}
                        className="inline-flex items-center gap-1 rounded border border-amber-400/80 bg-amber-950/90 hover:bg-amber-900/80 disabled:opacity-50 disabled:cursor-not-allowed px-2 py-1 text-[10px] font-mono font-semibold text-amber-100 cursor-pointer"
                      >
                        <FastForward className="h-3 w-3 text-amber-300" />
                        <span>[SIMULATION] 演示快进 +30min 观察期</span>
                      </button>
                    </div>

                    <div
                      role="progressbar"
                      aria-label="30-minute safety holdout timer"
                      aria-valuenow={state.holdoutElapsedSec}
                      aria-valuemin={0}
                      aria-valuemax={HOLDOUT_REQUIRED_SEC}
                      className="h-2 w-full overflow-hidden rounded-full bg-slate-800 border border-slate-700"
                    >
                      <div
                        className={`h-full transition-all ${
                          snapshot.holdoutComplete ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                        style={{ width: `${holdoutPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex-1 min-h-[300px] relative">
            <SceneCanvas3D
              sceneData={sceneData}
              telemetryById={viewSnapshot.telemetryById}
              selectedId={state.selectedId}
              onSelect={(id) => dispatch({ type: 'SELECT_EQUIPMENT', id })}
              renderStyle="engineering"
              climate="coastalDawn"
              showComplianceRulers={state.showComplianceRulers}
              showPowerFlow={state.showPowerFlow}
              cameraWaypoint={state.cameraWaypoint}
            />

            <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
              <div className="flex flex-wrap items-center gap-1 pointer-events-auto bg-slate-950/85 border border-slate-800 rounded p-1 backdrop-blur">
                {WAYPOINT_ORDER.map((wp) => (
                  <button
                    key={wp}
                    type="button"
                    onClick={() => dispatch({ type: 'SET_WAYPOINT', waypoint: wp })}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono transition cursor-pointer ${
                      state.cameraWaypoint === wp
                        ? 'bg-sky-600 text-white font-semibold'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {CAMERA_WAYPOINTS[wp].labelZh}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 pointer-events-auto bg-slate-950/85 border border-slate-800 rounded p-1 backdrop-blur">
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'TOGGLE_POWER_FLOW' })}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                    state.showPowerFlow
                      ? 'bg-cyan-900/80 text-cyan-200 border border-cyan-500/60'
                      : 'text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  <Zap className="h-3 w-3" />
                  <span>潮流拓扑</span>
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'TOGGLE_COMPLIANCE_RULERS' })}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                    state.showComplianceRulers
                      ? 'bg-sky-900/80 text-sky-200 border border-sky-400/70'
                      : 'text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  <Ruler className="h-3 w-3" />
                  <span>防火标尺</span>
                </button>
              </div>
            </div>
          </div>
        </main>

        <aside className="col-span-12 lg:col-span-4 flex flex-col min-h-0 border-l border-slate-800 bg-slate-950">
          <div className="shrink-0 border-b border-slate-800 grid grid-cols-2 p-1.5 gap-1.5 bg-slate-900/60">
            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_RIGHT_TAB', tab: 'protection_sop' })}
              className={`flex items-center justify-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium transition cursor-pointer ${
                state.rightTab === 'protection_sop'
                  ? 'bg-slate-800 text-sky-200 border border-sky-500/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>毫秒级保护与 SOP 联锁</span>
              {snapshot.totalSopCount > 0 && (
                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-slate-950 border border-slate-700">
                  {snapshot.completedSopCount}/{snapshot.totalSopCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_RIGHT_TAB', tab: 'spatial_compliance' })}
              className={`flex items-center justify-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium transition cursor-pointer ${
                state.rightTab === 'spatial_compliance'
                  ? 'bg-slate-800 text-sky-200 border border-sky-500/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Ruler className="h-3.5 w-3.5" />
              <span>GB 51048 防火间距审计</span>
              <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-emerald-950/90 text-emerald-300 border border-emerald-600/50">
                5/5
              </span>
            </button>
          </div>

          {state.rightTab === 'protection_sop' ? (
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
              <div className="rounded border border-slate-800 bg-slate-900/70 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded border border-cyan-500/50 bg-cyan-950/70 text-cyan-200">
                  IEC 61850 EVENT REPLAY (SIMULATION)
                </span>
                <button
                  type="button"
                  onClick={() => downloadFaultDrillReport(state, snapshot)}
                  className="inline-flex items-center gap-1 rounded border border-sky-400/70 bg-sky-950/80 hover:bg-sky-900/80 px-2 py-1 text-[10px] font-mono font-semibold text-sky-100 cursor-pointer"
                >
                  <Download className="h-3 w-3 text-sky-300" />
                  <span>导出故障演练报告 (.md)</span>
                </button>
              </div>

              <section className="rounded border border-slate-800 bg-slate-900/50 p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-slate-100">
                    毫秒级保护动作时序 (Protection Sequence Log)
                  </h3>
                  <span className="font-mono text-[10px] text-cyan-300">
                    {activeReplaySnapshot
                      ? `REPLAY t+${activeReplaySnapshot.tOffsetMs}ms`
                      : 'LIVE · IEC 61850-8-1'}
                  </span>
                </div>

                {snapshot.protectionTimeline.length === 0 ? (
                  <div className="rounded border border-emerald-500/30 bg-emerald-950/20 p-2.5 text-[11px] text-emerald-200 space-y-1">
                    <div className="font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span>全站保护出口处于热备用实时监视态</span>
                    </div>
                    <p className="text-[10px] text-slate-300 font-mono">
                      GOOSE Trip Matrix &lt; 10ms · Bender ISO1685 IMD · 86-Lockout · FK-5-1-12 Armed.
                      可在中栏注入故障工况点击毫秒级事件回放 3D 动作设备与开关状态。
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activeReplaySnapshot && (
                      <div className="rounded border border-cyan-400/70 bg-cyan-950/35 p-2.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 font-mono text-[10px]">
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/60 text-cyan-200 font-bold">
                              STEP {activeReplaySnapshot.stepIndex + 1}/{activeReplaySnapshot.totalSteps} · t+{activeReplaySnapshot.tOffsetMs}ms
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-sky-200 font-bold">
                              {activeReplaySnapshot.focusEquipmentId}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 font-mono text-[10px]">
                            <button
                              type="button"
                              disabled={activeReplaySnapshot.stepIndex <= 0}
                              onClick={() =>
                                dispatch({
                                  type: 'SELECT_REPLAY_STEP',
                                  index: activeReplaySnapshot.stepIndex - 1,
                                })
                              }
                              className="inline-flex items-center gap-0.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed px-1.5 py-0.5 text-slate-200 cursor-pointer"
                            >
                              <ChevronLeft className="h-3 w-3" />
                              <span>Prev</span>
                            </button>
                            <button
                              type="button"
                              disabled={
                                activeReplaySnapshot.stepIndex >= activeReplaySnapshot.totalSteps - 1
                              }
                              onClick={() =>
                                dispatch({
                                  type: 'SELECT_REPLAY_STEP',
                                  index: activeReplaySnapshot.stepIndex + 1,
                                })
                              }
                              className="inline-flex items-center gap-0.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed px-1.5 py-0.5 text-slate-200 cursor-pointer"
                            >
                              <span>Next</span>
                              <ChevronRight className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => dispatch({ type: 'SELECT_REPLAY_STEP', index: null })}
                              className="rounded border border-emerald-500/60 bg-emerald-950/80 hover:bg-emerald-900/70 px-1.5 py-0.5 text-emerald-200 cursor-pointer"
                            >
                              Return to Live
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 rounded bg-slate-950/85 border border-slate-800 p-1.5 font-mono text-[10px]">
                          <div>
                            <span className="text-slate-400 block text-[9px]">Station Power</span>
                            <span className="text-cyan-200 font-bold text-xs">
                              {activeReplaySnapshot.stationActivePowerMw.toFixed(2)} MW
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px]">35kV QF01 / QF02</span>
                            <span
                              className={`font-bold text-[10px] ${
                                activeReplaySnapshot.qf01Closed ? 'text-emerald-300' : 'text-red-300'
                              }`}
                            >
                              {activeReplaySnapshot.qf01Closed ? 'CLOSED' : '86-OPEN'} / CLOSED
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px]">DC KM / FK-5-1-12</span>
                            <span
                              className={`font-bold text-[10px] ${
                                activeReplaySnapshot.fk5112Released
                                  ? 'text-rose-300'
                                  : activeReplaySnapshot.dcContactorClosed
                                    ? 'text-emerald-300'
                                    : 'text-amber-300'
                              }`}
                            >
                              {activeReplaySnapshot.dcContactorClosed ? 'KM:ON' : 'KM:OPEN'} ·{' '}
                              {activeReplaySnapshot.fk5112Released ? 'AGENT ON' : 'ARMED'}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-0.5 text-[10px] font-mono">
                          <div className="text-slate-300">
                            <span className="text-slate-400">Acting Relay: </span>
                            <span className="text-sky-200">{activeReplaySnapshot.actingRelay}</span>
                          </div>
                          <div className="text-slate-200">
                            <span className="text-slate-400">Switchgear: </span>
                            <span>{activeReplaySnapshot.breakerContactorStateZh}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    <ol className="space-y-1.5 border-l-2 border-cyan-500/40 pl-2.5 ml-1">
                      {snapshot.protectionTimeline.map((ev, idx) => {
                        const stepSnap = deriveReplayStepSnapshot(state.scenario, idx)
                        const isSelected = state.replayStepIndex === idx
                        return (
                          <li key={`${ev.tOffsetMs}-${ev.actor}`}>
                            <button
                              type="button"
                              onClick={() =>
                                dispatch({
                                  type: 'SELECT_REPLAY_STEP',
                                  index: isSelected ? null : idx,
                                })
                              }
                              className={`w-full text-left rounded border p-2 space-y-0.5 transition cursor-pointer ${
                                isSelected
                                  ? 'border-cyan-400 bg-cyan-950/50'
                                  : 'border-slate-800 bg-slate-950/80 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10px]">
                                <span className="text-cyan-300 font-bold">
                                  t+{ev.tOffsetMs}ms · {ev.actor}
                                </span>
                                <span className="flex items-center gap-1">
                                  {stepSnap && (
                                    <span className="px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700 text-sky-300">
                                      {stepSnap.focusEquipmentId} · {stepSnap.stationActivePowerMw.toFixed(1)}MW
                                    </span>
                                  )}
                                  <span className="text-slate-400">{ev.standardRef}</span>
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-200 leading-snug">
                                {ev.actionZh}
                              </div>
                              <div className="text-[10px] text-slate-400 leading-snug">
                                {ev.actionEn}
                              </div>
                            </button>
                          </li>
                        )
                      })}
                    </ol>
                  </div>
                )}
              </section>

              <section className="rounded border border-slate-800 bg-slate-900/50 p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-100">
                    硬件防误闭锁应急 SOP (Hardware-Interlocked SOP)
                  </h3>
                  {snapshot.allSopCompleted && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500 text-emerald-200">
                      SOP SIGNED OFF
                    </span>
                  )}
                </div>

                {snapshot.sopChecklist.length === 0 ? (
                  <div className="text-[11px] text-slate-400 font-mono p-2 rounded bg-slate-950/60 border border-slate-800/80">
                    当前无活动故障工单。触发温差、绝缘或热失控工况后自动生成分级处置与硬件复归门禁清单。
                  </div>
                ) : (
                  <div className="space-y-2">
                    {snapshot.sopChecklist.map((item) => {
                      const pBadge = phaseBadge(item.phase)
                      const isLocked = item.lockedReasonZh !== null
                      const isAuto = item.phase === 'auto_interlock'
                      return (
                        <div
                          key={item.id}
                          className={`rounded border p-2.5 space-y-1.5 transition ${
                            isLocked
                              ? 'border-red-500/70 bg-red-950/25'
                              : item.completed
                                ? 'border-emerald-500/50 bg-emerald-950/20'
                                : 'border-slate-800 bg-slate-950/80'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <label
                              className={`flex items-start gap-2 flex-1 ${
                                isLocked || isAuto ? 'cursor-not-allowed' : 'cursor-pointer'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={item.completed}
                                disabled={isLocked || isAuto}
                                onChange={() =>
                                  dispatch({
                                    type: 'TOGGLE_SOP_ITEM',
                                    itemId: item.id,
                                    enforceHoldout: true,
                                  })
                                }
                                className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-emerald-500 disabled:opacity-50"
                              />
                              <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono text-[10px] font-bold text-slate-300">
                                    {item.code}
                                  </span>
                                  <span
                                    className={`font-mono text-[9px] px-1.5 py-0.2 rounded border ${pBadge.cls}`}
                                  >
                                    {pBadge.label}
                                  </span>
                                </div>
                                <div className="text-xs font-semibold text-slate-100">
                                  {item.titleZh}
                                </div>
                                <div className="text-[10px] text-slate-400">{item.titleEn}</div>
                              </div>
                            </label>
                          </div>

                          <p className="text-[11px] text-slate-300 leading-snug pl-6">
                            {item.detailZh}
                          </p>

                          {isLocked && (
                            <div
                              role="alert"
                              className="ml-6 rounded border border-red-500/80 bg-red-950/90 px-2.5 py-1.5 text-[11px] text-red-100 flex items-start gap-1.5"
                            >
                              <Lock className="h-3.5 w-3.5 text-red-300 shrink-0 mt-0.5" />
                              <div className="space-y-0.5">
                                <div className="font-semibold">{item.lockedReasonZh}</div>
                                {item.lockedReasonEn && (
                                  <div className="font-mono text-[10px] text-red-200/90">
                                    {item.lockedReasonEn}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {item.phase === 'reset_gate' && !isLocked && !item.completed && (
                            <div className="ml-6 rounded border border-emerald-500/60 bg-emerald-950/60 px-2.5 py-1 text-[10px] font-mono text-emerald-200 flex items-center gap-1.5">
                              <Unlock className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                              <span>硬件复归门禁允许：现场遥测与连续观察期均已达标，可勾选完成闭环签核</span>
                            </div>
                          )}
                        </div>
                      )
                    })}

                    {snapshot.allSopCompleted && (
                      <div className="rounded border border-emerald-500/70 bg-emerald-950/50 p-2.5 flex items-center justify-between gap-2">
                        <div className="text-[11px] text-emerald-100">
                          <div className="font-semibold">应急 SOP 全流程闭环签核已完成</div>
                          <div className="text-[10px] text-emerald-300 font-mono">
                            All interlocks verified &amp; reset gate signed off.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => dispatch({ type: 'INJECT_SCENARIO', scenario: 'NONE' })}
                          className="shrink-0 rounded border border-emerald-400 bg-emerald-800/80 hover:bg-emerald-700 px-2.5 py-1 text-[11px] font-mono font-semibold text-white cursor-pointer"
                        >
                          恢复全站 46.8MW 并网
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
              <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-slate-100">
                    三维防火间距合规审计 (GB 51048 / NFPA 855)
                  </h3>
                  <p className="text-[10px] text-slate-400 font-mono">
                    点击任意条目自动开启 3D 空间标尺、飞跃核验机位并展开三维坐标溯源
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'TOGGLE_COMPLIANCE_RULERS' })}
                  className={`shrink-0 inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-mono cursor-pointer ${
                    state.showComplianceRulers
                      ? 'border-sky-400 bg-sky-950 text-sky-100'
                      : 'border-slate-700 bg-slate-800 text-slate-300'
                  }`}
                >
                  <Ruler className="h-3 w-3" />
                  <span>{state.showComplianceRulers ? '隐藏 3D 标尺' : '显示 3D 标尺'}</span>
                </button>
              </div>

              <div className="space-y-2">
                {clearanceRows.map((row) => {
                  const active = state.activeClearanceRuleId === row.id
                  return (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() =>
                        dispatch({ type: 'INSPECT_CLEARANCE_RULE', ruleId: row.id })
                      }
                      className={`w-full text-left rounded border p-2.5 transition cursor-pointer space-y-2 ${
                        active
                          ? 'border-sky-400 bg-sky-950/45'
                          : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-slate-100">
                            {row.labelZh}
                          </div>
                          <div className="text-[10px] text-slate-400">{row.labelEn}</div>
                        </div>
                        <span className="shrink-0 inline-flex items-center gap-1 rounded border border-emerald-500/60 bg-emerald-950/80 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200">
                          {row.passed ? (
                            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <AlertTriangle className="h-3 w-3 text-red-400" />
                          )}
                          <span>PASS</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 rounded bg-slate-950/80 border border-slate-800/90 p-1.5 font-mono text-[10px]">
                        <div>
                          <span className="text-slate-400 block text-[9px]">实测净距 Measured</span>
                          <span className="text-sky-300 font-bold text-xs">
                            {row.measuredM.toFixed(2)}m
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[9px]">规范下限 Code Min</span>
                          <span className="text-slate-200 font-semibold text-xs">
                            ≥ {row.requiredMinM.toFixed(1)}m
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[9px]">安全裕度 Margin</span>
                          <span className="text-emerald-300 font-semibold text-xs">
                            +{row.marginM.toFixed(2)}m (+{row.marginPct}%)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                        <span>{row.standardClause}</span>
                        <span className="inline-flex items-center gap-1 text-sky-300">
                          <Eye className="h-3 w-3" />
                          <span>Frame {CAMERA_WAYPOINTS[row.waypoint].labelZh}</span>
                        </span>
                      </div>

                      {active && (
                        <div className="rounded border border-sky-500/50 bg-slate-950/90 p-2 space-y-1.5 font-mono text-[10px]">
                          <div className="flex items-center justify-between text-[9px] text-sky-300 font-semibold">
                            <span>3D BIM COORDINATE PROVENANCE (坐标溯源)</span>
                            <span>TARGET · {row.focusEquipmentId}</span>
                          </div>
                          <div className="text-slate-200 space-y-0.5">
                            <div>
                              <span className="text-slate-400">fromPoint: </span>
                              <span className="text-cyan-200">
                                ({row.fromPoint[0].toFixed(2)}m, {row.fromPoint[1].toFixed(2)}m,{' '}
                                {row.fromPoint[2].toFixed(2)}m)
                              </span>
                              <span className="text-slate-400"> · {row.fromEntityZh}</span>
                            </div>
                            <div>
                              <span className="text-slate-400">toPoint: </span>
                              <span className="text-cyan-200">
                                ({row.toPoint[0].toFixed(2)}m, {row.toPoint[1].toFixed(2)}m,{' '}
                                {row.toPoint[2].toFixed(2)}m)
                              </span>
                              <span className="text-slate-400"> · {row.toEntityZh}</span>
                            </div>
                          </div>
                          <div className="rounded bg-slate-900/90 border border-slate-800 px-2 py-1 text-slate-200 space-y-0.5">
                            <div>
                              <span className="text-slate-400">Euclidean d = </span>
                              <span>
                                √(({Math.abs(row.dxM).toFixed(2)})² + ({Math.abs(row.dyM).toFixed(2)})² + (
                                {Math.abs(row.dzM).toFixed(2)})²) ={' '}
                              </span>
                              <span className="text-sky-300 font-bold">
                                {row.euclideanM.toFixed(2)}m
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400">Safety Margin = </span>
                              <span className="text-emerald-300 font-semibold">
                                {row.euclideanM.toFixed(2)}m − {row.requiredMinM.toFixed(2)}m = +
                                {row.marginM.toFixed(2)}m (+{row.marginPct.toFixed(1)}%)
                              </span>
                            </div>
                          </div>
                          <div className="font-sans text-[11px] text-slate-300 leading-snug">
                            <span className="font-mono text-sky-300 mr-1">[{row.standardClause}]</span>
                            {row.clauseNoteZh}
                          </div>
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
