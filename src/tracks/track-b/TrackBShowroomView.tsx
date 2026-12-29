import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Award,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Columns2,
  Compass,
  Copy,
  Download,
  Expand,
  ExternalLink,
  FileSpreadsheet,
  Film,
  Flame,
  Globe,
  Layers,
  Mail,
  Maximize2,
  MessageSquare,
  Minimize2,
  Pause,
  Play,
  RotateCw,
  Ruler,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Waves,
  X,
  Zap,
} from 'lucide-react'
import { SceneCanvas3D } from '../../components/SceneCanvas3D'
import { CAMERA_WAYPOINTS, EQUIPMENT_SPECS } from '../../domain/stationData'
import { computeStationSnapshot } from '../../domain/telemetryEngine'
import type {
  CameraWaypointId,
  ClimatePresetId,
  EquipmentId,
  ParsedPascalScene,
  StudioMediaAsset,
} from '../../domain/types'
import { StudioMediaArtwork } from './StudioMediaArtwork'
import {
  CLIMATE_ORDER,
  CLIMATE_SCENARIOS,
  COMMERCIAL_COMPARISON_ROWS,
  DEFAULT_CUSTOM_RFQ_INPUT,
  DELIVERY_MILESTONES,
  PRESALES_PHONE_DISPLAY,
  PRESALES_RFQ_RECIPIENT,
  PRESALES_X_HANDLE,
  PRESALES_X_URL,
  RFQ_PROJECT_SCALES,
  RFQ_TARGET_REGION_SHOWS,
  SHOWROOM_COPY,
  TOUR_INTERVAL_MS,
  TOUR_WAYPOINT_ORDER,
  WAYPOINT_PITCH_CARDS,
  WHATSAPP_SHARE_BASE,
  buildBidTechnicalFactSheet,
  buildCustomShowroomRfq,
  normalizeStudioMediaList,
  parseShowroomQueryParams,
  resolveActiveStudioAsset,
  stepCameraWaypoint,
  type CustomRfqInput,
  type RfqProjectScale,
  type RfqTargetRegionShow,
  type ShowroomLang,
} from './showroomModel'

export interface TrackBShowroomViewProps {
  sceneData: ParsedPascalScene
  studioMedia: StudioMediaAsset[]
  pascalViewerUrl?: string | null
  externalLang?: ShowroomLang
  onLangChange?: (lang: ShowroomLang) => void
}

function ClimateIcon({ climate, className = 'h-4 w-4' }: { climate: ClimatePresetId; className?: string }) {
  if (climate === 'desert') return <Sun className={className} />
  if (climate === 'rainyNight') return <CloudRain className={className} />
  return <Waves className={className} />
}

const SPLIT_COMPARE_AERIAL_POSE = {
  position: [56, 40, 52] as [number, number, number],
  target: [2, 1.0, 0] as [number, number, number],
}

export function TrackBShowroomView({
  sceneData,
  studioMedia,
  pascalViewerUrl,
  externalLang,
  onLangChange,
}: TrackBShowroomViewProps) {
  const initialQuery = useMemo(
    () =>
      typeof window !== 'undefined'
        ? parseShowroomQueryParams(window.location.search)
        : { lang: 'zh' as ShowroomLang, autoTour: false, climate: null },
    []
  )

  const [internalLang, setInternalLang] = useState<ShowroomLang>(
    externalLang ?? initialQuery.lang
  )
  const lang: ShowroomLang = externalLang ?? internalLang
  const [climate, setClimate] = useState<ClimatePresetId>(initialQuery.climate ?? 'desert')
  const [waypoint, setWaypoint] = useState<CameraWaypointId>('overview')
  const [tourActive, setTourActive] = useState<boolean>(initialQuery.autoTour)
  const [tourProgressPct, setTourProgressPct] = useState<number>(0)
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true)
  const [showClearances, setShowClearances] = useState<boolean>(false)
  const [selectedId, setSelectedId] = useState<EquipmentId | null>(null)
  const [compareMode, setCompareMode] = useState<boolean>(false)
  const [splitPct, setSplitPct] = useState<number>(36)
  const [cinemaMode, setCinemaMode] = useState<boolean>(false)
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false)
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null)
  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState<boolean>(false)
  const [rfqModalOpen, setRfqModalOpen] = useState<boolean>(false)
  const [rfqInput, setRfqInput] = useState<CustomRfqInput>(DEFAULT_CUSTOM_RFQ_INPUT)
  const [brandPreviewEnabled, setBrandPreviewEnabled] = useState<boolean>(true)
  const [rfqCopied, setRfqCopied] = useState<boolean>(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [tick, setTick] = useState<number>(1)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const draggingSplitRef = useRef<boolean>(false)

  const copy = SHOWROOM_COPY[lang]
  const scenario = CLIMATE_SCENARIOS[climate]
  const pitchCard = WAYPOINT_PITCH_CARDS[waypoint]
  const normalizedMedia = useMemo(() => normalizeStudioMediaList(studioMedia), [studioMedia])
  const activeStudioAsset = useMemo(
    () => resolveActiveStudioAsset(normalizedMedia, climate, selectedMediaId),
    [normalizedMedia, climate, selectedMediaId]
  )
  const snapshot = useMemo(() => computeStationSnapshot('NONE', tick), [tick])
  const rfqPacket = useMemo(() => buildCustomShowroomRfq(rfqInput, lang), [rfqInput, lang])
  const activeBrandPreview = brandPreviewEnabled ? rfqInput.companyName.trim() : ''

  const showTransientToast = useCallback((message: string) => {
    setToastMessage(message)
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === message ? null : curr))
    }, 3600)
  }, [])

  const enterStationAlignedSplitCompare = useCallback(() => {
    setTourActive(false)
    setWaypoint('overview')
    setSplitPct(36)
    setCompareMode(true)
  }, [])

  const handleToggleCompareMode = useCallback(() => {
    if (compareMode) {
      setCompareMode(false)
    } else {
      enterStationAlignedSplitCompare()
    }
  }, [compareMode, enterStationAlignedSplitCompare])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTick((prev) => prev + 1)
    }, 2400)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!tourActive) {
      setTourProgressPct(0)
      return
    }
    const startedAt = performance.now()
    const interval = window.setInterval(() => {
      const elapsed = (performance.now() - startedAt) % TOUR_INTERVAL_MS
      setTourProgressPct(Math.min(100, (elapsed / TOUR_INTERVAL_MS) * 100))
    }, 90)
    const stepTimer = window.setInterval(() => {
      setWaypoint((prev) => stepCameraWaypoint(prev, 1))
    }, TOUR_INTERVAL_MS)
    return () => {
      window.clearInterval(interval)
      window.clearInterval(stepTimer)
    }
  }, [tourActive, waypoint])

  const handleSplitPointerMove = useCallback((clientX: number) => {
    if (!draggingSplitRef.current || !rootRef.current) return
    const rect = rootRef.current.getBoundingClientRect()
    if (rect.width <= 0) return
    const rawPct = ((clientX - rect.left) / rect.width) * 100
    setSplitPct(Math.min(86, Math.max(14, Math.round(rawPct))))
  }, [])

  useEffect(() => {
    if (!compareMode) return
    const onMove = (e: PointerEvent) => handleSplitPointerMove(e.clientX)
    const onUp = () => {
      draggingSplitRef.current = false
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [compareMode, handleSplitPointerMove])

  const handleToggleLanguage = (nextLang: ShowroomLang) => {
    setInternalLang(nextLang)
    onLangChange?.(nextLang)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      url.searchParams.set('lang', nextLang)
      window.history.replaceState({}, '', url.toString())
    }
  }

  const handleSelectClimate = (nextClimate: ClimatePresetId) => {
    setClimate(nextClimate)
    const match = normalizedMedia.find((m) => m.climate === nextClimate)
    if (match) setSelectedMediaId(match.id)
  }

  const handleToggleCinema = async () => {
    const next = !cinemaMode
    setCinemaMode(next)
    if (typeof document !== 'undefined') {
      try {
        if (next && !document.fullscreenElement && rootRef.current?.requestFullscreen) {
          await rootRef.current.requestFullscreen()
        } else if (!next && document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen()
        }
      } catch {
        void 0
      }
    }
  }

  const handleExportFactSheet = () => {
    const { filename, content } = buildBidTechnicalFactSheet({
      lang,
      climate,
      selectedEquipmentId: selectedId ?? pitchCard.spotlightEquipmentId,
      studioMedia: normalizedMedia,
    })
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
    showTransientToast(copy.exportSuccessToast)
  }

  const handleCopyRfq = async () => {
    const fullInquiry = `${rfqPacket.subject}\n\n${rfqPacket.body}`
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullInquiry)
      } else {
        const tempArea = document.createElement('textarea')
        tempArea.value = fullInquiry
        document.body.appendChild(tempArea)
        tempArea.select()
        document.execCommand('copy')
        document.body.removeChild(tempArea)
      }
      setRfqCopied(true)
      showTransientToast(copy.rfqCopiedButton)
      window.setTimeout(() => setRfqCopied(false), 2400)
    } catch {
      setRfqCopied(false)
    }
  }

  const handleDownloadRfqMarkdown = () => {
    const blob = new Blob([rfqPacket.body], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = rfqPacket.filename
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
    showTransientToast(copy.rfqDownloadToast)
  }

  const inspectedEquipmentId = selectedId
  const inspectedSpec = inspectedEquipmentId ? EQUIPMENT_SPECS[inspectedEquipmentId] : null
  const inspectedTelemetry = inspectedEquipmentId
    ? snapshot.telemetryById[inspectedEquipmentId]
    : null

  return (
    <div
      ref={rootRef}
      data-testid="track-b-showroom"
      className="relative h-full min-h-[640px] w-full overflow-hidden bg-slate-950 text-slate-100 select-none"
    >
      <div className="absolute inset-0">
        <SceneCanvas3D
          sceneData={sceneData}
          telemetryById={snapshot.telemetryById}
          selectedId={selectedId}
          onSelect={(id) => setSelectedId(id)}
          renderStyle="showroom"
          climate={climate}
          showComplianceRulers={showClearances}
          showPowerFlow={false}
          cameraWaypoint={waypoint}
          cameraOverride={compareMode ? SPLIT_COMPARE_AERIAL_POSE : null}
          autoOrbit={autoOrbit && !tourActive && !compareMode}
        />
      </div>

      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 85% 14%, ${scenario.glowRgba}, transparent 46%), linear-gradient(180deg, rgba(2,6,23,0.72) 0%, rgba(2,6,23,0) 22%, rgba(2,6,23,0) 72%, rgba(2,6,23,0.86) 100%)`,
        }}
      />

      {compareMode && (
        <div className="pointer-events-none absolute inset-0 z-10">
          <div
            className="pointer-events-auto absolute inset-0"
            style={{ clipPath: `inset(0 0 0 ${splitPct}%)` }}
          >
            <StudioMediaArtwork
              asset={activeStudioAsset}
              lang={lang}
              preferVideo={false}
              showHudOverlay={false}
              imagePositionClass="object-[38%_52%]"
              className="h-full w-full"
            />
          </div>

          <div className="absolute top-64 left-4 rounded-full border border-sky-400/40 bg-slate-950/85 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-sky-200 shadow-lg backdrop-blur-md">
            {copy.compareLive3dLabel}
          </div>
          <div className="absolute top-64 right-4 rounded-full border border-amber-400/45 bg-slate-950/85 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-amber-200 shadow-lg backdrop-blur-md">
            {copy.compareStudioLabel} · {scenario.tempBadge}
          </div>

          <div
            style={{ left: `${splitPct}%` }}
            className="pointer-events-auto absolute inset-y-0 z-20 -ml-5 flex w-10 cursor-ew-resize items-center justify-center"
            onPointerDown={(e) => {
              e.preventDefault()
              draggingSplitRef.current = true
            }}
          >
            <div className="h-full w-0.5 bg-gradient-to-b from-amber-300 via-white to-sky-400 shadow-[0_0_18px_rgba(255,255,255,0.85)]" />
            <button
              type="button"
              aria-label={copy.compareDragHint}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') setSplitPct((p) => Math.max(14, p - 4))
                if (e.key === 'ArrowRight') setSplitPct((p) => Math.min(86, p + 4))
              }}
              className="absolute flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-slate-950/95 text-white shadow-2xl transition hover:scale-105"
            >
              <Columns2 className="h-4 w-4 text-amber-300" />
            </button>
          </div>

          <div className="pointer-events-auto absolute bottom-28 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-slate-950/85 px-4 py-1.5 text-xs text-slate-200 shadow-xl backdrop-blur-md">
            <span>{copy.compareDragHint}</span>
          </div>
        </div>
      )}

      {!cinemaMode && (
        <header className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 pt-3.5 sm:px-6">
          <div className="flex items-center gap-3 rounded-2xl border border-white/12 bg-slate-950/75 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 shadow-inner"
              style={{
                background: `linear-gradient(135deg, ${scenario.accentHex}33, rgba(15,23,42,0.92))`,
              }}
            >
              <Sparkles className="h-5 w-5" style={{ color: scenario.accentHex }} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                  {copy.brandBadge}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  {copy.liveGridBadge} · {snapshot.totalActivePowerMw.toFixed(1)} MW · SOC{' '}
                  {snapshot.averageSocPct.toFixed(0)}%
                </span>
                {activeBrandPreview && (
                  <span
                    data-testid="custom-brand-preview-badge"
                    className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/55 bg-cyan-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-100 shadow-sm"
                  >
                    <Building2 className="h-3 w-3 text-cyan-300" />
                    <span>
                      {copy.brandPreviewBadgePrefix} {activeBrandPreview}
                    </span>
                    <button
                      type="button"
                      onClick={() => setBrandPreviewEnabled(false)}
                      aria-label={copy.closeLabel}
                      className="ml-0.5 cursor-pointer rounded-full p-0.5 text-cyan-200/80 hover:bg-cyan-400/20 hover:text-white"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                )}
              </div>
              <h1 className="text-sm font-bold tracking-tight text-white sm:text-base">
                {copy.stationTitle}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleCompareMode}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-xl transition ${
                compareMode
                  ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                  : 'border-white/15 bg-slate-950/75 text-slate-100 hover:border-amber-300/60'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5 text-amber-300" />
              <span>{compareMode ? copy.compareToggleOn : copy.compareToggleOff}</span>
            </button>

            <button
              type="button"
              onClick={() => setTourActive((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-xl transition ${
                tourActive
                  ? 'border-sky-400 bg-sky-500/25 text-sky-100'
                  : 'border-white/15 bg-slate-950/75 text-slate-100 hover:border-sky-400/60'
              }`}
            >
              {tourActive ? (
                <Pause className="h-3.5 w-3.5 text-sky-300" />
              ) : (
                <Play className="h-3.5 w-3.5 text-sky-300" />
              )}
              <span>{tourActive ? copy.guidedTourPause : copy.guidedTourStart}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowClearances((v) => !v)}
              className={`hidden cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium shadow-lg backdrop-blur-xl transition md:inline-flex ${
                showClearances
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                  : 'border-white/15 bg-slate-950/75 text-slate-300 hover:border-cyan-400/50'
              }`}
            >
              <Ruler className="h-3.5 w-3.5 text-cyan-300" />
              <span>{copy.clearancesLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoOrbit((v) => !v)}
              className={`hidden cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium shadow-lg backdrop-blur-xl transition xl:inline-flex ${
                autoOrbit
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                  : 'border-white/15 bg-slate-950/75 text-slate-300 hover:border-white/35'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>{copy.autoOrbitLabel}</span>
            </button>

            {pascalViewerUrl && (
              <a
                href={pascalViewerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/45 bg-indigo-950/80 px-3 py-2 text-xs font-semibold text-indigo-100 shadow-lg backdrop-blur-xl transition hover:border-indigo-300 hover:bg-indigo-900/85"
              >
                <ExternalLink className="h-3.5 w-3.5 text-indigo-300" />
                <span>{copy.hostedViewerLabel}</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setQuoteDrawerOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300/70 bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.35)] transition hover:brightness-110"
            >
              <Award className="h-3.5 w-3.5" />
              <span>{copy.commercialCtaLabel}</span>
            </button>

            <button
              type="button"
              data-testid="open-rfq-modal-header"
              onClick={() => setRfqModalOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300/80 bg-gradient-to-r from-emerald-400 to-teal-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.4)] transition hover:brightness-110"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{copy.rfqCtaButton}</span>
            </button>

            <div
              role="group"
              aria-label="Language switch"
              className="inline-flex items-center rounded-xl border border-white/15 bg-slate-950/80 p-0.5 shadow-lg backdrop-blur-xl"
            >
              <Globe className="mx-1.5 h-3.5 w-3.5 text-slate-400" />
              <button
                type="button"
                onClick={() => handleToggleLanguage('zh')}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  lang === 'zh'
                    ? 'bg-white text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                中文
              </button>
              <button
                type="button"
                onClick={() => handleToggleLanguage('en')}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  lang === 'en'
                    ? 'bg-white text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleCinema}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/80 px-2.5 py-2 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-xl transition hover:border-white/40"
              title={copy.cinemaEnterLabel}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{copy.cinemaEnterLabel}</span>
            </button>
          </div>
        </header>
      )}

      {cinemaMode && (
        <div className="relative z-20 flex items-center justify-between px-6 pt-4">
          <div className="rounded-full border border-white/15 bg-slate-950/70 px-4 py-1.5 text-xs font-semibold tracking-wide text-slate-200 backdrop-blur-xl">
            {copy.stationTitle} · {lang === 'en' ? scenario.headlineEn : scenario.headlineZh}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleLanguage(lang === 'en' ? 'zh' : 'en')}
              className="cursor-pointer rounded-full border border-white/15 bg-slate-950/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xl"
            >
              {lang === 'en' ? '中文' : 'EN'}
            </button>
            <button
              type="button"
              onClick={handleToggleCinema}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-300/60 bg-slate-950/85 px-3.5 py-1.5 text-xs font-semibold text-amber-200 backdrop-blur-xl"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              <span>{copy.cinemaExitLabel}</span>
            </button>
          </div>
        </div>
      )}

      <section
        aria-label={copy.climateDockLabel}
        className="relative z-20 mx-auto mt-3 flex max-w-4xl flex-wrap items-center justify-center gap-2 px-4"
      >
        {CLIMATE_ORDER.map((cId) => {
          const item = CLIMATE_SCENARIOS[cId]
          const active = climate === cId
          return (
            <button
              key={cId}
              type="button"
              onClick={() => handleSelectClimate(cId)}
              className={`group flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-2 text-left shadow-xl backdrop-blur-xl transition ${
                active
                  ? 'border-white/45 bg-slate-900/90 ring-1 ring-white/25'
                  : 'border-white/10 bg-slate-950/70 opacity-85 hover:border-white/25 hover:opacity-100'
              }`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 text-slate-950 shadow"
                style={{
                  backgroundColor: active ? item.accentHex : 'rgba(30,41,59,0.9)',
                  color: active ? '#020617' : item.accentHex,
                }}
              >
                <ClimateIcon climate={cId} className="h-4 w-4" />
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-white">
                    {lang === 'en' ? item.shortLabelEn : item.shortLabelZh}
                  </span>
                  <span
                    className="rounded px-1.5 py-0.2 font-mono text-[10px] font-bold"
                    style={{
                      backgroundColor: `${item.accentHex}24`,
                      color: item.accentHex,
                    }}
                  >
                    {item.tempBadge}
                  </span>
                </div>
                <p className="hidden text-[10px] text-slate-400 sm:block">
                  {lang === 'en' ? item.regionBadgeEn : item.regionBadgeZh}
                </p>
              </div>
            </button>
          )
        })}
      </section>

      {!cinemaMode && !compareMode && (
        <aside className="z-20 hidden w-80 flex-col gap-2.5 lg:absolute lg:top-36 lg:right-6 lg:flex">
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950/82 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5">
                <Film className="h-3.5 w-3.5 text-amber-300" />
                <span className="text-xs font-semibold text-white">{copy.studioDockTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] font-medium text-slate-200 transition hover:border-amber-300/60 hover:text-white"
              >
                <Expand className="h-3 w-3" />
                <span>{copy.studioDockExpand}</span>
              </button>
            </div>

            <div
              onClick={() => setLightboxOpen(true)}
              className="group relative h-44 w-full cursor-pointer"
            >
              <StudioMediaArtwork
                asset={activeStudioAsset}
                lang={lang}
                preferVideo={Boolean(activeStudioAsset.videoUrl)}
                className="h-full w-full transition duration-500 group-hover:scale-[1.02]"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5 border-t border-white/10 bg-slate-950/90 p-2.5">
              {scenario.kpis.map((kpi) => (
                <div
                  key={kpi.labelEn}
                  className="rounded-xl border border-white/8 bg-white/[0.03] px-2 py-1.5"
                >
                  <div className="truncate text-[9px] text-slate-400">
                    {lang === 'en' ? kpi.labelEn : kpi.labelZh}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] font-bold text-white">
                    {kpi.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1.5 border-t border-white/10 px-2.5 py-2">
              {normalizedMedia.slice(0, 4).map((m) => {
                const isCurr = m.id === activeStudioAsset.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setClimate(m.climate)
                      setSelectedMediaId(m.id)
                    }}
                    className={`relative h-10 flex-1 cursor-pointer overflow-hidden rounded-lg border transition ${
                      isCurr
                        ? 'border-amber-300 ring-1 ring-amber-300/60'
                        : 'border-white/10 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <StudioMediaArtwork
                      asset={m}
                      lang={lang}
                      showHudOverlay={false}
                      className="h-full w-full"
                    />
                  </button>
                )
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-white/12 bg-slate-950/75 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-300 shadow-xl backdrop-blur-xl">
            <p>{lang === 'en' ? scenario.engineeringNoteEn : scenario.engineeringNoteZh}</p>
          </div>
        </aside>
      )}

      {inspectedSpec && inspectedTelemetry && !cinemaMode && (
        <aside
          data-testid="equipment-spec-card"
          className="absolute top-36 left-4 z-20 w-80 rounded-2xl border border-sky-400/35 bg-slate-950/88 p-4 shadow-2xl backdrop-blur-xl sm:left-6"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-mono text-[10px] font-bold tracking-widest text-sky-300 uppercase">
                {copy.assetDrawerTitle}
              </span>
              <h3 className="mt-0.5 text-sm font-bold text-white">
                {lang === 'en' ? inspectedSpec.labelEn : inspectedSpec.labelZh}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label={copy.closeLabel}
              className="cursor-pointer rounded-lg border border-white/10 p-1 text-slate-400 hover:border-white/30 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2">
              <div className="text-[10px] text-slate-400">{copy.assetLivePower}</div>
              <div className="mt-0.5 font-mono text-xs font-bold text-emerald-300">
                {(inspectedTelemetry.powerKw / 1000).toFixed(2)} MW
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2">
              <div className="text-[10px] text-slate-400">
                {inspectedSpec.kind === 'bess_cabin' ? copy.assetLiveDeltaT : copy.assetFireZone}
              </div>
              <div className="mt-0.5 font-mono text-xs font-bold text-sky-300">
                {inspectedSpec.kind === 'bess_cabin'
                  ? `${inspectedTelemetry.deltaTempC.toFixed(1)} °C`
                  : inspectedSpec.fireZone}
              </div>
            </div>
            {inspectedSpec.kind === 'bess_cabin' && (
              <>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2">
                  <div className="text-[10px] text-slate-400">{copy.assetLiveSoc}</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-white">
                    {inspectedTelemetry.socPct.toFixed(1)}% · SOH {inspectedTelemetry.sohPct.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2">
                  <div className="text-[10px] text-slate-400">{copy.assetLiveInsulation}</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-white">
                    {inspectedTelemetry.insulationKOhm} kΩ
                  </div>
                </div>
              </>
            )}
          </div>

          <dl className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5 text-[11px]">
            <div>
              <dt className="text-slate-400">{copy.assetCapacity}</dt>
              <dd className="font-medium text-slate-100">{inspectedSpec.ratedCapacityLabel}</dd>
            </div>
            <div>
              <dt className="text-slate-400">{copy.assetVoltage}</dt>
              <dd className="font-mono text-slate-200">{inspectedSpec.voltageClassLabel}</dd>
            </div>
            <div>
              <dt className="text-slate-400">{copy.assetCooling}</dt>
              <dd className="text-slate-200">{inspectedSpec.coolingTypeLabel}</dd>
            </div>
          </dl>
        </aside>
      )}

      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2.5 p-4 sm:px-6 sm:pb-5">
        <div className="flex flex-col items-stretch justify-between gap-3 lg:flex-row lg:items-end">
          <div className="pointer-events-auto max-w-xl rounded-2xl border border-white/15 bg-slate-950/84 p-4 shadow-2xl backdrop-blur-xl">
            {tourActive && (
              <div className="mb-2.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-300 transition-all duration-100"
                  style={{ width: `${tourProgressPct}%` }}
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-sky-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-300">
                  {pitchCard.stepNumber}
                </span>
                <span className="text-xs font-semibold tracking-wide text-amber-300 uppercase">
                  {lang === 'en' ? pitchCard.badgeEn : pitchCard.badgeZh}
                </span>
                {tourActive && (
                  <span className="rounded-full border border-sky-400/40 bg-sky-950/90 px-2 py-0.5 font-mono text-[10px] text-sky-200">
                    {copy.guidedTourRunningBadge}
                  </span>
                )}
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-950/70 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                {pitchCard.standardBadge}
              </span>
            </div>

            <h2 className="mt-1.5 text-base font-bold text-white sm:text-lg">
              {lang === 'en' ? pitchCard.headlineEn : pitchCard.headlineZh}
            </h2>
            {!cinemaMode && (
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {lang === 'en' ? pitchCard.summaryEn : pitchCard.summaryZh}
              </p>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-2.5">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 shrink-0 text-amber-300" />
                <div>
                  <div className="text-[10px] text-slate-400">
                    {lang === 'en'
                      ? pitchCard.primaryMetricLabelEn
                      : pitchCard.primaryMetricLabelZh}
                  </div>
                  <div className="font-mono text-xs font-bold text-white sm:text-sm">
                    {pitchCard.primaryMetricValue}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 shrink-0 text-sky-300" />
                <div>
                  <div className="text-[10px] text-slate-400">
                    {lang === 'en'
                      ? pitchCard.secondaryMetricLabelEn
                      : pitchCard.secondaryMetricLabelZh}
                  </div>
                  <div className="font-mono text-xs font-bold text-white sm:text-sm">
                    {pitchCard.secondaryMetricValue}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-col items-start gap-2 lg:items-end">
            {!cinemaMode && (
              <div className="flex items-center gap-2 lg:hidden">
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/85 px-3 py-1.5 text-xs font-semibold text-amber-200 backdrop-blur-xl"
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>{copy.studioDockExpand}</span>
                </button>
                <span className="text-[11px] text-slate-400">{copy.inspectAssetHint}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-950/85 p-1.5 shadow-2xl backdrop-blur-xl">
              <button
                type="button"
                aria-label={copy.waypointPrev}
                onClick={() => setWaypoint((prev) => stepCameraWaypoint(prev, -1))}
                className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 transition hover:border-white/30 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {TOUR_WAYPOINT_ORDER.map((wpId, idx) => {
                const wp = CAMERA_WAYPOINTS[wpId]
                const isCurrent = waypoint === wpId
                return (
                  <button
                    key={wpId}
                    type="button"
                    onClick={() => setWaypoint(wpId)}
                    className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                      isCurrent
                        ? 'bg-white font-bold text-slate-950 shadow'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-70">0{idx + 1}</span>{' '}
                    <span className="hidden sm:inline">
                      {lang === 'en' ? wp.labelEn : wp.labelZh}
                    </span>
                  </button>
                )
              })}

              <button
                type="button"
                aria-label={copy.waypointNext}
                onClick={() => setWaypoint((prev) => stepCameraWaypoint(prev, 1))}
                className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 transition hover:border-white/30 hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </footer>

      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.studioLightboxTitle}
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/88 p-4 backdrop-blur-xl sm:p-8"
        >
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <Layers className="h-5 w-5 text-amber-300" />
                <h3 className="text-base font-bold text-white">{copy.studioLightboxTitle}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLightboxOpen(false)
                    enterStationAlignedSplitCompare()
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300/60 bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/25"
                >
                  <Columns2 className="h-3.5 w-3.5" />
                  <span>{copy.studioLaunchSplit}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  className="cursor-pointer rounded-xl border border-white/15 p-2 text-slate-300 hover:border-white/40 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-3">
              <div className="relative min-h-[340px] lg:col-span-2">
                <StudioMediaArtwork
                  asset={activeStudioAsset}
                  lang={lang}
                  preferVideo={true}
                  showHudOverlay={false}
                  showVideoControls={true}
                  className="h-full min-h-[360px] w-full"
                />
              </div>

              <div className="flex flex-col justify-between border-t border-white/10 bg-slate-950/75 p-5 lg:border-t-0 lg:border-l">
                <div className="space-y-4">
                  <div>
                    <span className="font-mono text-[10px] tracking-widest text-amber-300 uppercase">
                      {activeStudioAsset.sourceBadge}
                    </span>
                    <h4 className="mt-1 text-lg font-bold text-white">
                      {lang === 'en' ? activeStudioAsset.titleEn : activeStudioAsset.titleZh}
                    </h4>
                    <p className="mt-1 text-xs text-slate-300">
                      {lang === 'en'
                        ? activeStudioAsset.subtitleEn
                        : activeStudioAsset.subtitleZh}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-slate-900/90 p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
                      <Compass className="h-3.5 w-3.5 text-sky-300" />
                      <span>{copy.studioPromptLabel}</span>
                    </div>
                    <p className="mt-2 font-mono text-[11px] leading-relaxed text-slate-400">
                      {activeStudioAsset.prompt}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {normalizedMedia.map((item) => {
                      const selected = item.id === activeStudioAsset.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setClimate(item.climate)
                            setSelectedMediaId(item.id)
                          }}
                          className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2 text-left transition ${
                            selected
                              ? 'border-amber-300 bg-amber-400/10'
                              : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                          }`}
                        >
                          <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg">
                            <StudioMediaArtwork
                              asset={item}
                              lang={lang}
                              showHudOverlay={false}
                              className="h-full w-full"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold text-white">
                              {lang === 'en' ? item.titleEn : item.titleZh}
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-slate-400">
                              {CLIMATE_SCENARIOS[item.climate].tempBadge} · {item.sourceBadge}
                            </div>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {quoteDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.quoteDrawerTitle}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/78 backdrop-blur-md"
        >
          <div className="flex h-full w-full max-w-3xl flex-col overflow-hidden border-l border-white/15 bg-slate-950 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 bg-gradient-to-r from-amber-500/12 via-slate-900 to-slate-950 px-6 py-5">
              <div>
                <span className="font-mono text-[10px] font-bold tracking-widest text-amber-300 uppercase">
                  {copy.quoteDrawerBadge}
                </span>
                <h2 className="mt-1 text-xl font-bold text-white">{copy.quoteDrawerTitle}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {copy.quoteDrawerSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuoteDrawerOpen(false)}
                aria-label={copy.closeLabel}
                className="cursor-pointer rounded-xl border border-white/15 p-2 text-slate-300 hover:border-white/40 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              <div>
                <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                  {copy.audienceHeading}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {copy.audienceTags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-100"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-amber-300" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-white/12 bg-slate-900/70">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-slate-900">
                      <th className="p-3 font-semibold text-slate-300">{copy.tableColDimension}</th>
                      <th className="p-3 font-semibold text-rose-300">{copy.tableColLegacy}</th>
                      <th className="p-3 font-semibold text-emerald-300">{copy.tableColPascal}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {COMMERCIAL_COMPARISON_ROWS.map((row) => (
                      <tr key={row.id} className="hover:bg-white/[0.02]">
                        <td className="p-3 font-semibold text-white">
                          {lang === 'en' ? row.dimensionEn : row.dimensionZh}
                        </td>
                        <td className="p-3 text-slate-400">
                          {lang === 'en' ? row.legacyUnityUeEn : row.legacyUnityUeZh}
                        </td>
                        <td className="p-3 font-medium text-emerald-100">
                          {lang === 'en' ? row.pascalTurnkeyEn : row.pascalTurnkeyZh}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                  <FileSpreadsheet className="h-4 w-4 text-sky-300" />
                  <span>{copy.timelineHeading}</span>
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {DELIVERY_MILESTONES.map((ms) => (
                    <div
                      key={ms.windowLabelEn}
                      className="rounded-2xl border border-white/10 bg-slate-900/60 p-3.5"
                    >
                      <span className="rounded bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                        {lang === 'en' ? ms.windowLabelEn : ms.windowLabelZh}
                      </span>
                      <h4 className="mt-1.5 text-xs font-bold text-white">
                        {lang === 'en' ? ms.titleEn : ms.titleZh}
                      </h4>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                        {lang === 'en' ? ms.deliverableEn : ms.deliverableZh}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-slate-900/95 px-6 py-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-mono">
                <a
                  href={`mailto:${PRESALES_RFQ_RECIPIENT}`}
                  className="rounded border border-slate-700 bg-slate-800/80 px-2 py-1 hover:border-sky-400/60 text-sky-200"
                >
                  {PRESALES_RFQ_RECIPIENT}
                </a>
                <a
                  href={WHATSAPP_SHARE_BASE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border border-slate-700 bg-slate-800/80 px-2 py-1 hover:border-emerald-400/60 text-emerald-200"
                >
                  WhatsApp {PRESALES_PHONE_DISPLAY}
                </a>
                <a
                  href={PRESALES_X_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border border-slate-700 bg-slate-800/80 px-2 py-1 hover:border-cyan-400/60 text-cyan-200"
                >
                  X {PRESALES_X_HANDLE}
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleExportFactSheet}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-slate-100 shadow transition hover:border-cyan-300/60 hover:text-white"
                >
                  <Download className="h-4 w-4 text-cyan-300" />
                  <span>{copy.exportSpecButton}</span>
                </button>
                <button
                  type="button"
                  data-testid="open-rfq-modal-drawer"
                  onClick={() => {
                    setQuoteDrawerOpen(false)
                    setRfqModalOpen(true)
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-300/80 bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.38)] transition hover:brightness-110"
                >
                  <Send className="h-4 w-4" />
                  <span>{copy.rfqCtaButton}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {rfqModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.rfqModalTitle}
          data-testid="custom-rfq-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-lg sm:p-6"
        >
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-emerald-400/30 bg-slate-950 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 bg-gradient-to-r from-emerald-500/15 via-slate-900 to-slate-950 px-6 py-4">
              <div>
                <span className="font-mono text-[10px] font-bold tracking-widest text-emerald-300 uppercase">
                  {copy.rfqModalBadge}
                </span>
                <h2 className="mt-1 text-lg font-bold text-white sm:text-xl">
                  {copy.rfqModalTitle}
                </h2>
                <p className="mt-0.5 text-xs text-slate-300">{copy.rfqModalSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setRfqModalOpen(false)}
                aria-label={copy.closeLabel}
                className="cursor-pointer rounded-xl border border-white/15 p-2 text-slate-300 hover:border-white/40 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div>
                  <label
                    htmlFor="rfq-company-name"
                    className="block text-xs font-semibold text-slate-200"
                  >
                    {copy.rfqCompanyLabel}
                  </label>
                  <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="rfq-company-name"
                      data-testid="rfq-company-input"
                      type="text"
                      value={rfqInput.companyName}
                      onChange={(e) => {
                        const nextName = e.target.value
                        setRfqInput((prev) => ({ ...prev, companyName: nextName }))
                        setBrandPreviewEnabled(true)
                      }}
                      placeholder={copy.rfqCompanyPlaceholder}
                      className="flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      data-testid="rfq-apply-brand-preview"
                      onClick={() => {
                        setBrandPreviewEnabled(true)
                        if (rfqInput.companyName.trim()) {
                          setRfqModalOpen(false)
                        }
                      }}
                      className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                    >
                      <Building2 className="h-3.5 w-3.5 text-cyan-300" />
                      <span>{copy.rfqApplyBrandButton}</span>
                    </button>
                  </div>
                  {rfqInput.companyName.trim() && (
                    <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-950/60 px-2.5 py-0.5 text-[11px] font-medium text-cyan-200">
                      <Sparkles className="h-3 w-3 text-cyan-300" />
                      <span>
                        {copy.brandPreviewBadgePrefix} {rfqInput.companyName.trim()}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="rfq-contact"
                    className="block text-xs font-semibold text-slate-200"
                  >
                    {copy.rfqContactLabel}
                  </label>
                  <input
                    id="rfq-contact"
                    type="text"
                    value={rfqInput.contactEmailOrWechat}
                    onChange={(e) =>
                      setRfqInput((prev) => ({
                        ...prev,
                        contactEmailOrWechat: e.target.value,
                      }))
                    }
                    placeholder={copy.rfqContactPlaceholder}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="rfq-project-scale"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      {copy.rfqScaleLabel}
                    </label>
                    <select
                      id="rfq-project-scale"
                      value={rfqInput.projectScale}
                      onChange={(e) =>
                        setRfqInput((prev) => ({
                          ...prev,
                          projectScale: e.target.value as RfqProjectScale,
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                    >
                      {RFQ_PROJECT_SCALES.map((scale) => (
                        <option key={scale} value={scale}>
                          {scale}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="rfq-region-show"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      {copy.rfqRegionShowLabel}
                    </label>
                    <select
                      id="rfq-region-show"
                      value={rfqInput.targetRegionShow}
                      onChange={(e) =>
                        setRfqInput((prev) => ({
                          ...prev,
                          targetRegionShow: e.target.value as RfqTargetRegionShow,
                        }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                    >
                      {RFQ_TARGET_REGION_SHOWS.map((regionShow) => (
                        <option key={regionShow} value={regionShow}>
                          {regionShow}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-200">
                    {copy.rfqDeliverySpeedLabel}
                  </span>
                  <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() =>
                        setRfqInput((prev) => ({ ...prev, deliverySpeed: '48h-rush' }))
                      }
                      className={`cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        rfqInput.deliverySpeed === '48h-rush'
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                          : 'border-white/12 bg-slate-900 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {copy.rfqDelivery48hLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRfqInput((prev) => ({ ...prev, deliverySpeed: '5d-standard' }))
                      }
                      className={`cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        rfqInput.deliverySpeed === '5d-standard'
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                          : 'border-white/12 bg-slate-900 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {copy.rfqDelivery5dLabel}
                    </button>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/12 bg-slate-900/80 px-3.5 py-2.5 text-xs text-slate-200 transition hover:border-emerald-400/50">
                  <input
                    type="checkbox"
                    checked={rfqInput.includeBrandSkin}
                    onChange={(e) =>
                      setRfqInput((prev) => ({
                        ...prev,
                        includeBrandSkin: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-emerald-400"
                  />
                  <span>{copy.rfqBrandSkinLabel}</span>
                </label>

                <div>
                  <label
                    htmlFor="rfq-notes"
                    className="block text-xs font-semibold text-slate-200"
                  >
                    {copy.rfqNotesLabel}
                  </label>
                  <textarea
                    id="rfq-notes"
                    rows={3}
                    value={rfqInput.notes}
                    onChange={(e) =>
                      setRfqInput((prev) => ({ ...prev, notes: e.target.value }))
                    }
                    placeholder={copy.rfqNotesPlaceholder}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-white/12 bg-slate-900/85 p-4 lg:col-span-6">
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                    <span className="text-xs font-bold tracking-wide text-emerald-300 uppercase">
                      {copy.rfqPreviewHeading}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {rfqPacket.filename}
                    </span>
                  </div>
                  <div className="mt-2.5 rounded-xl border border-white/10 bg-slate-950/90 p-3">
                    <div className="text-xs font-bold text-amber-200">{rfqPacket.subject}</div>
                    <pre
                      data-testid="rfq-summary-preview"
                      className="mt-2 max-h-64 overflow-y-auto font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-slate-300"
                    >
                      {rfqPacket.body}
                    </pre>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    data-testid="rfq-copy-button"
                    onClick={handleCopyRfq}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:border-emerald-300/60 hover:bg-slate-700"
                  >
                    <Copy className="h-3.5 w-3.5 text-emerald-300" />
                    <span>{rfqCopied ? copy.rfqCopiedButton : copy.rfqCopyButton}</span>
                  </button>

                  <a
                    href={rfqPacket.mailtoHref}
                    data-testid="rfq-email-link"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/20 px-3.5 py-2.5 text-xs font-semibold text-sky-100 transition hover:bg-sky-500/30"
                  >
                    <Mail className="h-3.5 w-3.5 text-sky-300" />
                    <span>{copy.rfqEmailButton}</span>
                  </a>

                  <a
                    href={rfqPacket.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="rfq-whatsapp-link"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300/80 bg-gradient-to-r from-emerald-400 to-teal-400 px-3.5 py-2.5 text-xs font-bold text-slate-950 shadow-lg transition hover:brightness-110"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{copy.rfqWhatsappButton}</span>
                  </a>

                  <button
                    type="button"
                    data-testid="rfq-download-button"
                    onClick={handleDownloadRfqMarkdown}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-300/60 bg-amber-400/15 px-3.5 py-2.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-400/25"
                  >
                    <Download className="h-3.5 w-3.5 text-amber-300" />
                    <span>{copy.rfqDownloadButton}</span>
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 font-mono text-[11px] text-slate-300">
                  <a
                    href={`mailto:${PRESALES_RFQ_RECIPIENT}`}
                    className="text-sky-300 hover:underline"
                  >
                    {PRESALES_RFQ_RECIPIENT}
                  </a>
                  <a
                    href={WHATSAPP_SHARE_BASE}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-300 hover:underline"
                  >
                    {PRESALES_PHONE_DISPLAY}
                  </a>
                  <a
                    href={PRESALES_X_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="rfq-x-link"
                    className="text-cyan-300 hover:underline"
                  >
                    X {PRESALES_X_HANDLE}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-2xl border border-emerald-400/50 bg-emerald-950/95 px-4 py-3 text-xs font-semibold text-emerald-100 shadow-2xl backdrop-blur-xl"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}
