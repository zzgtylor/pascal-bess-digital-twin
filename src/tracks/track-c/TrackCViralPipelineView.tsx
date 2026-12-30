import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Columns2,
  Flame,
  Layers,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Terminal,
  Zap,
} from 'lucide-react'
import { SceneCanvas3D } from '../../components/SceneCanvas3D'
import { DEFAULT_STUDIO_MEDIA, EQUIPMENT_SPECS } from '../../domain/stationData'
import { computeStationSnapshot } from '../../domain/telemetryEngine'
import type {
  CameraWaypointId,
  ClimatePresetId,
  EquipmentId,
  FaultScenarioId,
  ParsedPascalScene,
  RenderStyleMode,
  StudioMediaAsset,
} from '../../domain/types'
import { StudioFallbackPlate } from './StudioFallbackPlate'
import {
  AGENT_ENGINEERING_PROMPT,
  clampCurtainPct,
  DEFAULT_MCP_TOOL_COUNT,
  evaluateReelTimeline,
  MCP_TRACE_STEPS,
  parseInitialReelTime,
  REEL_DURATION_SEC,
  shouldAutoplayReel,
  type PipelineStageId,
} from './trackCPipelineMachine'

export interface TrackCViralPipelineViewProps {
  sceneData: ParsedPascalScene
  studioMedia: StudioMediaAsset[]
  mcpToolCount?: number
}

const AUTHOR_X_URL = ['https:', '', 'x.com', 'ZzgTylor'].join('/')
const AUTHOR_GITHUB_URL = ['https:', '', 'github.com', 'zzgtylor', 'pascal-bess-digital-twin'].join('/')
const AUTHOR_WHATSAPP_URL = ['https:', '', 'wa.me', '14484426128'].join('/')

const STAGE_TABS: ReadonlyArray<{
  id: PipelineStageId
  label: string
  shortBadge: string
}> = [
  {
    id: 1,
    label: '1. Coding Agent -> Pascal MCP Whitebox',
    shortBadge: 'MCP JSON-RPC',
  },
  {
    id: 2,
    label: '2. Pascal Max AI Studio Photoreal',
    shortBadge: 'Split Curtain',
  },
  {
    id: 3,
    label: '3. Live IEC-61850 Fault Digital Twin',
    shortBadge: 'SCADA + GOOSE',
  },
]

export function TrackCViralPipelineView({
  sceneData,
  studioMedia,
  mcpToolCount = DEFAULT_MCP_TOOL_COUNT,
}: TrackCViralPipelineViewProps) {
  const initialSearch = typeof window !== 'undefined' ? window.location.search : ''
  const initialReelOffset = useMemo(() => parseInitialReelTime(initialSearch), [initialSearch])
  const initialAuto = useMemo(() => shouldAutoplayReel(initialSearch), [initialSearch])

  const [isPlayingReel, setIsPlayingReel] = useState<boolean>(initialAuto)
  const [reelElapsedSec, setReelElapsedSec] = useState<number>(initialReelOffset ?? 0)
  const [showReelBar, setShowReelBar] = useState<boolean>(
    initialAuto || initialReelOffset !== null
  )

  const [manualStage, setManualStage] = useState<PipelineStageId>(1)
  const [manualClimate, setManualClimate] = useState<ClimatePresetId>('desert')
  const [manualCurtainPct, setManualCurtainPct] = useState<number>(52)
  const [manualScenario, setManualScenario] = useState<FaultScenarioId>('NONE')
  const [manualWaypoint, setManualWaypoint] = useState<CameraWaypointId>('overview')
  const [selectedId, setSelectedId] = useState<EquipmentId | null>('BESS-A2')
  const [showComplianceRulers, setShowComplianceRulers] = useState<boolean>(false)
  const [telemetryTick, setTelemetryTick] = useState<number>(0)
  const [failedImageUrls, setFailedImageUrls] = useState<Record<string, boolean>>({})

  const curtainContainerRef = useRef<HTMLDivElement | null>(null)
  const draggingCurtainRef = useRef<boolean>(false)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setTelemetryTick((t) => t + 1)
    }, 400)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    const win = window as Window & { __seekTrackCReel?: (sec: number) => void }
    win.__seekTrackCReel = (sec: number) => {
      setIsPlayingReel(false)
      setShowReelBar(true)
      setReelElapsedSec(Math.max(0.01, Math.min(REEL_DURATION_SEC, sec)))
    }
    return () => {
      delete win.__seekTrackCReel
    }
  }, [])
  useEffect(() => {
    if (!isPlayingReel) return
    let rafId = 0
    let lastTs = performance.now()

    const step = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000))
      lastTs = now
      setReelElapsedSec((prev) => {
        const next = prev + dt
        if (next >= REEL_DURATION_SEC) {
          setIsPlayingReel(false)
          return REEL_DURATION_SEC
        }
        return next
      })
      rafId = window.requestAnimationFrame(step)
    }

    rafId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(rafId)
  }, [isPlayingReel])

  const reelDriven = isPlayingReel || (showReelBar && reelElapsedSec > 0)
  const reelFrame = useMemo(
    () => evaluateReelTimeline(reelElapsedSec, mcpToolCount),
    [reelElapsedSec, mcpToolCount]
  )

  const activeStage: PipelineStageId = reelDriven ? reelFrame.stage : manualStage
  const activeClimate: ClimatePresetId = reelDriven ? reelFrame.climate : manualClimate
  const activeCurtainPct: number = reelDriven ? reelFrame.curtainPct : manualCurtainPct
  const activeScenario: FaultScenarioId = reelDriven ? reelFrame.faultScenario : manualScenario
  const activeWaypoint: CameraWaypointId = reelDriven ? reelFrame.cameraWaypoint : manualWaypoint
  const activeSelectedId: EquipmentId | null = reelDriven
    ? reelFrame.selectedEquipmentId
    : selectedId

  const renderStyle: RenderStyleMode =
    activeStage === 1 ? 'whitebox' : activeStage === 2 ? 'showroom' : 'engineering'

  const mediaCatalog = studioMedia.length > 0 ? studioMedia : DEFAULT_STUDIO_MEDIA
  const activeStudioAsset = useMemo(() => {
    return (
      mediaCatalog.find((m) => m.climate === activeClimate) ??
      DEFAULT_STUDIO_MEDIA.find((m) => m.climate === activeClimate) ??
      mediaCatalog[0] ??
      DEFAULT_STUDIO_MEDIA[0]
    )
  }, [mediaCatalog, activeClimate])

  const snapshot = useMemo(
    () => computeStationSnapshot(activeScenario, telemetryTick),
    [activeScenario, telemetryTick]
  )

  const inspectedId: EquipmentId = activeSelectedId ?? 'BESS-A2'
  const inspectedTelemetry = snapshot.telemetryById[inspectedId]
  const inspectedSpec = EQUIPMENT_SPECS[inspectedId]
  const bessA2Telemetry = snapshot.telemetryById['BESS-A2']
  const isThermalRunaway = activeScenario === 'THERMAL_RUNAWAY'

  const switchToManualStage = useCallback(
    (nextStage: PipelineStageId) => {
      setIsPlayingReel(false)
      setShowReelBar(false)
      setReelElapsedSec(0)
      setManualStage(nextStage)
      if (nextStage === 1) {
        setManualScenario('NONE')
        setManualWaypoint('overview')
      } else if (nextStage === 2) {
        setManualScenario('NONE')
        setManualWaypoint('overview')
      } else {
        setSelectedId('BESS-A2')
        setManualWaypoint(manualScenario === 'THERMAL_RUNAWAY' ? 'cabinCloseup' : 'zoneA')
      }
    },
    [manualScenario]
  )

  const startViralReel = useCallback(() => {
    setShowReelBar(true)
    setReelElapsedSec(0)
    setIsPlayingReel(true)
  }, [])

  const stopViralReel = useCallback(() => {
    setManualStage(reelFrame.stage)
    setManualClimate(reelFrame.climate)
    setManualCurtainPct(reelFrame.curtainPct)
    setManualScenario(reelFrame.faultScenario)
    setManualWaypoint(reelFrame.cameraWaypoint)
    if (reelFrame.selectedEquipmentId) {
      setSelectedId(reelFrame.selectedEquipmentId)
    }
    setIsPlayingReel(false)
    setShowReelBar(false)
    setReelElapsedSec(0)
  }, [reelFrame])

  const toggleThermalRunaway = useCallback(() => {
    setIsPlayingReel(false)
    setShowReelBar(false)
    setReelElapsedSec(0)
    setManualStage(3)
    if (activeScenario === 'THERMAL_RUNAWAY') {
      setManualScenario('NONE')
      setManualWaypoint('overview')
    } else {
      setManualScenario('THERMAL_RUNAWAY')
      setSelectedId('BESS-A2')
      setManualWaypoint('cabinCloseup')
    }
  }, [activeScenario])

  const updateCurtainFromClientX = useCallback((clientX: number) => {
    const el = curtainContainerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    const pct = ((clientX - rect.left) / rect.width) * 100
    setIsPlayingReel(false)
    setShowReelBar(false)
    setReelElapsedSec(0)
    setManualStage(2)
    setManualCurtainPct(clampCurtainPct(pct))
  }, [])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingCurtainRef.current) return
      updateCurtainFromClientX(e.clientX)
    }
    const onUp = () => {
      draggingCurtainRef.current = false
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [updateCurtainFromClientX])

  const visibleMcpCalls = reelDriven ? reelFrame.visibleMcpCalls : mcpToolCount
  const visibleStepsCount = reelDriven ? reelFrame.visibleTraceSteps : MCP_TRACE_STEPS.length
  const useStudioFallback = Boolean(failedImageUrls[activeStudioAsset.imageUrl])

  return (
    <div className="relative flex h-full min-h-[680px] w-full flex-col overflow-hidden bg-slate-950 text-slate-100">
      <header className="z-30 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-950/95 px-4 py-2.5 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-950/70 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-emerald-300">
            <Terminal className="h-3.5 w-3.5" />
            AGENT -&gt; PASCAL MCP -&gt; 3D TWIN
          </span>
          <span className="hidden font-mono text-xs text-slate-400 xl:inline">
            {mcpToolCount} MCP Calls · {sceneData.nodeCount} Graph Nodes · 0 Issues
          </span>
        </div>

        <nav
          aria-label="3-Stage Agent-to-3D Pipeline"
          className="flex flex-wrap items-center gap-1.5"
        >
          {STAGE_TABS.map((tab) => {
            const active = activeStage === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchToManualStage(tab.id)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? tab.id === 3 && isThermalRunaway
                      ? 'border-red-400 bg-red-950/90 text-red-100 shadow-sm shadow-red-500/30'
                      : 'border-sky-400 bg-sky-950/90 text-sky-100 shadow-sm shadow-sky-500/20'
                    : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? 'bg-sky-400/20 text-sky-200' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {tab.shortBadge}
                </span>
              </button>
            )
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-1.5">
          <a
            href={AUTHOR_X_URL}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="track-c-x-link"
            className="inline-flex items-center rounded-lg border border-sky-400/50 bg-sky-950/70 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-sky-200 hover:border-sky-300"
          >
            X @ZzgTylor
          </a>
          <a
            href="mailto:fiee973939@gmail.com"
            className="hidden md:inline-flex items-center rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 hover:border-cyan-400/60"
          >
            fiee973939@gmail.com
          </a>
          <a
            href={AUTHOR_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden lg:inline-flex items-center rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 font-mono text-[11px] text-emerald-300 hover:border-emerald-400/60"
          >
            +1 448-442-6128
          </a>
          <a
            href={AUTHOR_GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden xl:inline-flex items-center rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-slate-500"
          >
            GitHub
          </a>
          {isPlayingReel ? (
            <button
              type="button"
              onClick={stopViralReel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/80 bg-amber-500/20 px-3.5 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/30 cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Stop 30s Reel ({reelFrame.timecodeLabel})
            </button>
          ) : (
            <button
              type="button"
              onClick={startViralReel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/80 bg-emerald-500/20 px-3.5 py-1.5 text-xs font-bold text-emerald-200 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-500/30 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              ▶ Play 30s Viral Reel
            </button>
          )}
        </div>
      </header>
      <div ref={curtainContainerRef} className="relative flex-1 overflow-hidden">
        <div className="absolute inset-0">
          <SceneCanvas3D
            sceneData={sceneData}
            telemetryById={snapshot.telemetryById}
            selectedId={activeSelectedId}
            onSelect={(id) => {
              if (reelDriven) return
              setSelectedId(id)
            }}
            renderStyle={renderStyle}
            climate={activeClimate}
            showComplianceRulers={showComplianceRulers}
            showPowerFlow={activeStage === 3}
            cameraWaypoint={activeWaypoint}
            autoOrbit={activeStage === 2 && !isPlayingReel}
          />
        </div>
        {activeStage === 1 && (
          <>
            <aside
              aria-label="Pascal MCP JSON-RPC Terminal Stream"
              className="pointer-events-auto absolute top-4 left-4 z-20 flex max-h-[calc(100%-2rem)] w-[min(470px,calc(100%-2rem))] flex-col overflow-hidden rounded-xl border border-slate-700/90 bg-slate-950/92 shadow-2xl backdrop-blur-md"
            >
              <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                  <span className="ml-1 font-mono text-[11px] font-semibold text-slate-300">
                    npx @pascal-app/cli mcp connect · stdio JSON-RPC 2.0
                  </span>
                </div>
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                  {visibleMcpCalls}/{mcpToolCount} calls · 0 issues
                </span>
              </div>
              <div className="border-b border-slate-800/80 bg-slate-900/75 px-3.5 py-2.5">
                <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-sky-400">
                  <span>Agent Prompt -&gt; scripts/build-bess-mcp.mjs</span>
                  <span>Pascal v1.1.6</span>
                </div>
                <p className="font-mono text-[11px] leading-relaxed text-slate-200">
                  &ldquo;{AGENT_ENGINEERING_PROMPT}&rdquo;
                </p>
              </div>
              <div className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-2.5 font-mono text-[11px]">
                {MCP_TRACE_STEPS.slice(0, visibleStepsCount).map((step) => (
                  <div
                    key={step.id}
                    className="rounded-lg border border-slate-800/90 bg-slate-900/65 px-2.5 py-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sky-300">
                        <span className="mr-1.5 text-slate-500">{step.callRangeLabel}</span>
                        {step.toolName}
                      </span>
                      <span className="shrink-0 text-[10px] text-emerald-400">
                        {step.durationMs}ms ✓
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[10px] text-slate-400">
                      params: {step.argsSummary}
                    </div>
                    <div className="truncate text-[10px] text-emerald-300/90">
                      -&gt; {step.resultSummary}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-slate-800 bg-slate-900/90 px-3.5 py-2 font-mono text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  verify_scene: 0 issues · 2,400 tris budget
                </span>
                <span className="text-slate-400">{sceneData.nodeCount} nodes</span>
              </div>
            </aside>
            <div className="pointer-events-auto absolute top-4 right-4 z-20 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/88 p-1.5 shadow-lg backdrop-blur">
              {(['overview', 'zoneA', 'fireLane'] as const).map((wp) => (
                <button
                  key={wp}
                  type="button"
                  onClick={() => {
                    setIsPlayingReel(false)
                    setShowReelBar(false)
                    setManualWaypoint(wp)
                  }}
                  className={`rounded-lg px-2.5 py-1 font-mono text-[11px] transition cursor-pointer ${
                    activeWaypoint === wp
                      ? 'bg-sky-500/25 text-sky-200 border border-sky-400/60'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {wp === 'overview' ? 'Aerial Overview' : wp === 'zoneA' ? 'Zone A Array' : '9.16m Fire Break'}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowComplianceRulers((v) => !v)}
                className={`rounded-lg px-2.5 py-1 font-mono text-[11px] transition cursor-pointer ${
                  showComplianceRulers
                    ? 'border border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                NFPA 855 Rulers
              </button>
            </div>
          </>
        )}
        {activeStage === 2 && (
          <>
            <div
              data-testid="studio-curtain-layer"
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
              style={{ clipPath: `inset(0 0 0 ${activeCurtainPct}%)` }}
            >
              {useStudioFallback ? (
                <StudioFallbackPlate
                  climate={activeClimate}
                  title={activeStudioAsset.titleEn}
                  badge={activeStudioAsset.sourceBadge}
                />
              ) : (
                <img
                  src={activeStudioAsset.imageUrl}
                  alt={activeStudioAsset.titleEn}
                  onError={() =>
                    setFailedImageUrls((prev) => ({
                      ...prev,
                      [activeStudioAsset.imageUrl]: true,
                    }))
                  }
                  className="h-full w-full object-cover select-none"
                />
              )}
            </div>
            <div
              role="slider"
              tabIndex={0}
              aria-label="Before and After Studio Split Curtain"
              aria-valuemin={8}
              aria-valuemax={92}
              aria-valuenow={Math.round(activeCurtainPct)}
              onPointerDown={(e) => {
                e.preventDefault()
                draggingCurtainRef.current = true
                updateCurtainFromClientX(e.clientX)
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  setIsPlayingReel(false)
                  setShowReelBar(false)
                  setManualCurtainPct((p) => clampCurtainPct(p - 5))
                } else if (e.key === 'ArrowRight') {
                  setIsPlayingReel(false)
                  setShowReelBar(false)
                  setManualCurtainPct((p) => clampCurtainPct(p + 5))
                }
              }}
              style={{ left: `${activeCurtainPct}%` }}
              className="pointer-events-auto absolute inset-y-0 z-20 -ml-5 flex w-10 cursor-ew-resize items-center justify-center select-none"
            >
              <div className="h-full w-0.5 bg-white shadow-[0_0_16px_rgba(56,189,248,0.95)]" />
              <div className="absolute flex items-center gap-1.5 rounded-full border border-sky-300 bg-slate-950/95 px-3 py-1.5 font-mono text-[11px] font-bold text-white shadow-xl">
                <Columns2 className="h-3.5 w-3.5 text-sky-400" />
                <span>{Math.round(activeCurtainPct)}%</span>
              </div>
            </div>
            <div className="pointer-events-none absolute top-4 left-4 z-20 rounded-lg border border-slate-700/90 bg-slate-950/88 px-3 py-1.5 backdrop-blur">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-sky-300">
                <Layers className="h-3.5 w-3.5" />
                BEFORE · LIVE PASCAL 3D SCENE GRAPH
              </div>
              <div className="font-mono text-[10px] text-slate-400">
                Real-time WebGL · {sceneData.nodeCount} nodes · 16 procedural recipes
              </div>
            </div>
            <div className="pointer-events-auto absolute top-4 right-4 z-20 flex max-w-md flex-col items-end gap-2">
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-400/40 bg-slate-950/90 p-1.5 shadow-xl backdrop-blur">
                {(
                  [
                    { id: 'desert', label: 'Desert Golden Hour (48°C)' },
                    { id: 'rainyNight', label: 'Rainy Night Floodlit' },
                    { id: 'coastalDawn', label: 'Coastal C5 Dawn' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setIsPlayingReel(false)
                      setShowReelBar(false)
                      setManualClimate(preset.id)
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                      activeClimate === preset.id
                        ? 'border border-amber-400/80 bg-amber-500/25 text-amber-100'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-slate-700/85 bg-slate-950/88 px-3.5 py-2.5 text-right shadow-xl backdrop-blur">
                <div className="flex items-center justify-end gap-1.5 font-mono text-[11px] font-bold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  AFTER · {activeStudioAsset.sourceBadge.toUpperCase()}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-white">
                  {activeStudioAsset.titleEn}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-300">
                  {activeStudioAsset.subtitleEn}
                </div>
                <div className="mt-2 flex items-center justify-end gap-2">
                  <span className="font-mono text-[10px] text-slate-400">Sweep Curtain</span>
                  <input
                    type="range"
                    aria-label="Sweep Studio Split Curtain"
                    min={8}
                    max={92}
                    value={Math.round(activeCurtainPct)}
                    onChange={(e) => {
                      setIsPlayingReel(false)
                      setShowReelBar(false)
                      setManualCurtainPct(clampCurtainPct(Number(e.target.value)))
                    }}
                    className="h-1.5 w-32 accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </>
        )}
        {activeStage === 3 && (
          <>
            {isThermalRunaway && (
              <div
                role="alert"
                className="pointer-events-auto absolute top-3 left-1/2 z-30 w-[min(860px,calc(100%-2rem))] -translate-x-1/2 rounded-xl border-2 border-red-400 bg-red-950/95 px-4 py-2.5 shadow-[0_0_35px_rgba(239,68,68,0.55)] backdrop-blur"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-5 w-5 shrink-0 animate-pulse text-red-300" />
                    <span className="rounded bg-red-500 px-2 py-0.5 font-mono text-xs font-black text-white">
                      CRIT-TR-999
                    </span>
                    <span className="text-xs font-bold text-red-100 sm:text-sm">
                      BESS-A2 LEVEL-3 THERMAL RUNAWAY · Cell #184 {bessA2Telemetry.maxCellTempC.toFixed(1)}°C · H2 {bessA2Telemetry.h2Ppm} ppm
                    </span>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-red-200">
                    NFPA 855 / IEC 61850 GOOSE
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-xs font-semibold text-amber-200">
                  18ms HVDC Trip -&gt; 82ms 35kV QF01 Lockout -&gt; 650ms FK-5-1-12 Release
                </div>
              </div>
            )}
            <div
              className={`pointer-events-auto absolute left-4 z-20 flex w-[min(410px,calc(100%-2rem))] flex-col gap-2.5 ${
                isThermalRunaway ? 'top-24' : 'top-4'
              }`}
            >
              <div className="rounded-xl border border-slate-700/90 bg-slate-950/92 p-3.5 shadow-2xl backdrop-blur">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    IEC-61850 Fault Injection Drill
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      isThermalRunaway
                        ? 'bg-red-500/25 text-red-300 border border-red-400/50 animate-pulse'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {isThermalRunaway ? 'CRITICAL TRIP ACTIVE' : 'NOMINAL 50MW DISPATCH'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={toggleThermalRunaway}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-extrabold tracking-wide shadow-lg transition cursor-pointer sm:text-sm ${
                    isThermalRunaway
                      ? 'border-slate-500 bg-slate-800 text-slate-100 hover:bg-slate-700'
                      : 'border-red-400 bg-gradient-to-r from-red-600 to-orange-600 text-white shadow-red-600/30 hover:from-red-500 hover:to-orange-500'
                  }`}
                >
                  {isThermalRunaway ? (
                    <>
                      <RotateCcw className="h-4 w-4" />
                      Reset BESS-A2 &amp; Restore Nominal 50MW Dispatch
                    </>
                  ) : (
                    <>
                      <Flame className="h-4 w-4" />
                      Trigger BESS-A2 Thermal Runaway (138.6°C / H2 340ppm)
                    </>
                  )}
                </button>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'cabinCloseup', label: 'BESS-A2 Closeup' },
                      { id: 'zoneA', label: 'North 50MWh Array' },
                      { id: 'pcsSkid', label: '12.5MW PCS Skid' },
                      { id: 'overview', label: 'Station Overview' },
                    ] as const
                  ).map((wp) => (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => {
                        setIsPlayingReel(false)
                        setShowReelBar(false)
                        setManualWaypoint(wp.id)
                      }}
                      className={`rounded-md border px-2 py-1 font-mono text-[10px] transition cursor-pointer ${
                        activeWaypoint === wp.id
                          ? 'border-sky-400 bg-sky-950 text-sky-200'
                          : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {wp.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowComplianceRulers((v) => !v)}
                    className={`rounded-md border px-2 py-1 font-mono text-[10px] transition cursor-pointer ${
                      showComplianceRulers
                        ? 'border-emerald-400 bg-emerald-950 text-emerald-200'
                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Clearances
                  </button>
                </div>
              </div>
              {snapshot.protectionTimeline.length > 0 && (
                <div className="rounded-xl border border-red-500/45 bg-slate-950/92 p-3.5 shadow-2xl backdrop-blur">
                  <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                    <span className="font-bold text-red-300">
                      AUTOMATED PROTECTION CASCADE
                    </span>
                    <span className="text-slate-400">&lt; 1,000 ms containment</span>
                  </div>
                  <div className="space-y-1.5">
                    {snapshot.protectionTimeline.map((ev, idx) => {
                      const highlighted =
                        !reelDriven || idx < reelFrame.activeCascadeCount
                      return (
                        <div
                          key={`${ev.tOffsetMs}-${ev.actor}`}
                          className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition ${
                            highlighted
                              ? 'border-red-500/50 bg-red-950/45 text-slate-100'
                              : 'border-slate-800 bg-slate-900/40 text-slate-500'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-amber-300">
                              t+{ev.tOffsetMs}ms · {ev.actor}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {ev.standardRef}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[10px] leading-snug text-slate-200">
                            {ev.actionEn}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
            <aside
              aria-label="Live IEC-61850 Telemetry HUD"
              className={`pointer-events-auto absolute right-4 z-20 flex w-[min(360px,calc(100%-2rem))] flex-col gap-2.5 ${
                isThermalRunaway ? 'top-24' : 'top-4'
              }`}
            >
              <div className="rounded-xl border border-slate-700/90 bg-slate-950/92 p-3.5 shadow-2xl backdrop-blur">
                <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-bold text-sky-300">
                    <Zap className="h-3.5 w-3.5" />
                    35KV STATION BUS TELEMETRY
                  </span>
                  <span className="text-slate-400">{snapshot.gridFrequencyHz.toFixed(2)} Hz</span>
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono">
                  <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2">
                    <div className="text-[10px] text-slate-400">Net Active Power</div>
                    <div className="text-sm font-bold text-white">
                      {snapshot.totalActivePowerMw.toFixed(2)} MW
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2">
                    <div className="text-[10px] text-slate-400">35kV GIS Bus / SOC</div>
                    <div className="text-sm font-bold text-sky-300">
                      {snapshot.busVoltageKv.toFixed(2)} kV · {snapshot.averageSocPct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2">
                    <div className="text-[10px] text-slate-400">Peak Cell Temp</div>
                    <div
                      className={`text-sm font-bold ${
                        snapshot.maxStationTempC > 60 ? 'text-red-400' : 'text-emerald-300'
                      }`}
                    >
                      {snapshot.maxStationTempC.toFixed(1)} °C
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2">
                    <div className="text-[10px] text-slate-400">Peak H2 Off-Gas</div>
                    <div
                      className={`text-sm font-bold ${
                        snapshot.maxStationH2Ppm > 50 ? 'text-red-400' : 'text-emerald-300'
                      }`}
                    >
                      {snapshot.maxStationH2Ppm} ppm
                    </div>
                  </div>
                </div>
              </div>
              <div
                className={`rounded-xl border p-3.5 shadow-2xl backdrop-blur ${
                  inspectedTelemetry.severity === 'critical'
                    ? 'border-red-400 bg-red-950/90'
                    : inspectedTelemetry.severity === 'alarm'
                      ? 'border-orange-400/80 bg-slate-950/92'
                      : 'border-slate-700/90 bg-slate-950/92'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-mono text-xs font-extrabold text-white">
                      {inspectedSpec.id} · {inspectedSpec.fireZone}
                    </div>
                    <div className="text-[11px] text-slate-300">{inspectedSpec.labelEn}</div>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      inspectedTelemetry.severity === 'critical'
                        ? 'bg-red-500 text-white'
                        : inspectedTelemetry.severity === 'alarm'
                          ? 'bg-orange-500/30 text-orange-200'
                          : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {inspectedTelemetry.severity}
                  </span>
                </div>

                {inspectedTelemetry.activeAlarmCode && (
                  <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-red-400/50 bg-black/35 p-2 font-mono text-[11px] text-red-200">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                    <div>
                      <span className="font-bold text-white">
                        {inspectedTelemetry.activeAlarmCode}:
                      </span>{' '}
                      {inspectedTelemetry.activeAlarmTextEn}
                    </div>
                  </div>
                )}

                <div className="mt-2.5 grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                  <div className="rounded bg-black/30 px-2 py-1.5">
                    <span className="text-slate-400">T_max / ΔT:</span>{' '}
                    <span className="font-bold text-white">
                      {inspectedTelemetry.maxCellTempC.toFixed(1)}°C /{' '}
                      {inspectedTelemetry.deltaTempC.toFixed(1)}°C
                    </span>
                  </div>
                  <div className="rounded bg-black/30 px-2 py-1.5">
                    <span className="text-slate-400">H2 / CO:</span>{' '}
                    <span className="font-bold text-white">
                      {inspectedTelemetry.h2Ppm} / {inspectedTelemetry.coPpm} ppm
                    </span>
                  </div>
                  <div className="rounded bg-black/30 px-2 py-1.5">
                    <span className="text-slate-400">HVDC Bus:</span>{' '}
                    <span
                      className={`font-bold ${
                        inspectedTelemetry.dcContactorClosed ? 'text-emerald-300' : 'text-red-300'
                      }`}
                    >
                      {inspectedTelemetry.dcContactorClosed ? 'CLOSED' : 'TRIPPED OPEN'}
                    </span>
                  </div>
                  <div className="rounded bg-black/30 px-2 py-1.5">
                    <span className="text-slate-400">FK-5-1-12:</span>{' '}
                    <span
                      className={`font-bold ${
                        inspectedTelemetry.fireAgentReleased ? 'text-amber-300' : 'text-slate-300'
                      }`}
                    >
                      {inspectedTelemetry.fireAgentReleased ? 'DISCHARGED' : 'ARMED'}
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </>
        )}
        {showReelBar && (
          <div
            data-testid="viral-reel-progress"
            className="pointer-events-auto absolute right-4 bottom-4 left-4 z-30 rounded-xl border border-slate-700/90 bg-slate-950/94 px-4 py-2.5 shadow-2xl backdrop-blur"
          >
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    isPlayingReel ? 'animate-ping bg-emerald-400' : 'bg-sky-400'
                  }`}
                />
                <span className="font-bold text-white">{reelFrame.stageHeadline}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-emerald-300">{reelFrame.timecodeLabel}</span>
                {!isPlayingReel && (
                  <button
                    type="button"
                    onClick={startViralReel}
                    className="rounded border border-emerald-400/60 bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
                  >
                    Replay
                  </button>
                )}
              </div>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={REEL_DURATION_SEC}
              aria-valuenow={Math.round(reelElapsedSec)}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                if (rect.width <= 0) return
                const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
                setShowReelBar(true)
                setReelElapsedSec(+(ratio * REEL_DURATION_SEC).toFixed(2))
              }}
              className="relative h-2.5 w-full cursor-pointer overflow-hidden rounded-full bg-slate-800"
            >
              <div
                className={`h-full transition-[width] duration-75 ${
                  reelFrame.tripBannerActive
                    ? 'bg-gradient-to-r from-emerald-400 via-amber-400 to-red-500'
                    : 'bg-gradient-to-r from-sky-400 to-emerald-400'
                }`}
                style={{ width: `${reelFrame.progressPct}%` }}
              />
              {[9, 19, 21].map((sec) => (
                <div
                  key={sec}
                  style={{ left: `${(sec / REEL_DURATION_SEC) * 100}%` }}
                  className={`absolute inset-y-0 w-0.5 ${sec === 21 ? "bg-red-400/80" : "bg-slate-950/80"}`}
                />
              ))}
            </div>

            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
              <span>00:00 Stage 1 · MCP Whitebox (39 calls)</span>
              <span>00:09 Stage 2 · Studio Split Curtain</span>
              <span>00:19 Stage 3 · Twin -&gt; 00:21 CRIT-TR-999 Trip</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
