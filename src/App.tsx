import { lazy, Suspense, useEffect, useState } from 'react'
import { parsePascalScene } from './domain/pascalSceneParser'
import { DEFAULT_STUDIO_MEDIA } from './domain/stationData'
import type {
  ParsedPascalScene,
  PortfolioTrackId,
  StudioMediaAsset,
} from './domain/types'

const TrackAEngineeringView = lazy(() =>
  import('./tracks/track-a/TrackAEngineeringView').then((m) => ({
    default: m.TrackAEngineeringView,
  }))
)
const TrackBShowroomView = lazy(() =>
  import('./tracks/track-b/TrackBShowroomView').then((m) => ({
    default: m.TrackBShowroomView,
  }))
)
const TrackCViralPipelineView = lazy(() =>
  import('./tracks/track-c/TrackCViralPipelineView').then((m) => ({
    default: m.TrackCViralPipelineView,
  }))
)

const AUTHOR_X_URL = ['https:', '', 'x.com', 'ZzgTylor'].join('/')
const AUTHOR_WHATSAPP_URL = ['https:', '', 'wa.me', '14484426128'].join('/')

interface StudioManifestPayload {
  pascalViewerUrl?: string | null
  pascalEditorUrl?: string | null
  assets?: StudioMediaAsset[]
}

function readInitialTrack(): PortfolioTrackId {
  const params = new URLSearchParams(window.location.search)
  const raw = (params.get('track') ?? params.get('mode') ?? 'a').toLowerCase()
  if (raw === 'b' || raw === 'showroom') return 'b'
  if (raw === 'c' || raw === 'viral') return 'c'
  return 'a'
}

function readKioskFlag(): boolean {
  const params = new URLSearchParams(window.location.search)
  return params.get('kiosk') === '1'
}

function readInitialLang(): 'zh' | 'en' {
  const params = new URLSearchParams(window.location.search)
  return params.get('lang')?.toLowerCase() === 'en' ? 'en' : 'zh'
}

export function App() {
  const [track, setTrack] = useState<PortfolioTrackId>(readInitialTrack)
  const [kiosk, setKiosk] = useState<boolean>(readKioskFlag)
  const [lang, setLang] = useState<'zh' | 'en'>(readInitialLang)
  const [sceneData, setSceneData] = useState<ParsedPascalScene | null>(null)
  const [studioMedia, setStudioMedia] = useState<StudioMediaAsset[]>(DEFAULT_STUDIO_MEDIA)
  const [pascalViewerUrl, setPascalViewerUrl] = useState<string | null>(null)
  const [mcpToolCount, setMcpToolCount] = useState<number>(39)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function bootstrap() {
      try {
        const sceneRes = await fetch('./data/bess-station-build.json')
        if (!sceneRes.ok) {
          throw new Error(`Failed to load Pascal scene JSON (${sceneRes.status})`)
        }
        const rawScene: unknown = await sceneRes.json()
        if (cancelled) return
        setSceneData(parsePascalScene(rawScene))

        const manifestRes = await fetch('./data/bess-mcp-manifest.json').catch(() => null)
        if (manifestRes && manifestRes.ok) {
          const m = (await manifestRes.json()) as { toolCallCount?: number }
          if (!cancelled && typeof m.toolCallCount === 'number') {
            setMcpToolCount(m.toolCallCount)
          }
        }

        const studioRes = await fetch('./data/studio-manifest.json').catch(() => null)
        if (studioRes && studioRes.ok) {
          const sm = (await studioRes.json()) as StudioManifestPayload
          if (!cancelled) {
            if (Array.isArray(sm.assets) && sm.assets.length > 0) {
              setStudioMedia(sm.assets)
            }
            if (sm.pascalViewerUrl) {
              setPascalViewerUrl(sm.pascalViewerUrl)
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : String(err))
        }
      }
    }
    void bootstrap()
    return () => {
      cancelled = true
    }
  }, [])

  function switchTrack(next: PortfolioTrackId) {
    setTrack(next)
    const url = new URL(window.location.href)
    url.searchParams.set('track', next)
    if (lang === 'en') {
      url.searchParams.set('lang', 'en')
    }
    window.history.replaceState(null, '', url.toString())
  }

  if (loadError) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-950 text-red-300 font-mono text-sm p-6">
        Scene load failure: {loadError}
      </div>
    )
  }

  if (!sceneData) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-950 text-slate-300 font-mono text-sm">
        Loading 50MW / 100MWh Pascal MCP Scene Graph (51 nodes)...
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden">
      {!kiosk && (
        <header className="h-11 shrink-0 border-b border-slate-800/90 bg-slate-950/95 px-3 flex items-center justify-between gap-2 z-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span className="font-semibold text-xs tracking-wide text-slate-100 truncate">
              50MW / 100MWh BESS Digital Twin Portfolio
            </span>
            <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[11px] font-mono text-cyan-300">
              Pascal MCP 1.1.6 · {mcpToolCount} Calls · {sceneData.nodeCount} Nodes · 0 Issues
            </span>
          </div>

          <nav className="flex items-center gap-1 bg-slate-900/90 p-0.5 rounded-lg border border-slate-800">
            <button
              type="button"
              data-testid="switch-track-a"
              onClick={() => switchTrack('a')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                track === 'a'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {lang === 'en'
                ? 'A · Engineering & Safety SOP'
                : 'A · 敲门拿 Offer (工程 SOP 看板)'}
            </button>
            <button
              type="button"
              data-testid="switch-track-b"
              onClick={() => switchTrack('b')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                track === 'b'
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {lang === 'en'
                ? 'B · Executive 3D Showroom'
                : 'B · 卖定制服务 (双语售前 3D 展厅)'}
            </button>
            <button
              type="button"
              data-testid="switch-track-c"
              onClick={() => switchTrack('c')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                track === 'c'
                  ? 'bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/50 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {lang === 'en'
                ? 'C · MCP-to-Twin Pipeline'
                : 'C · 找合作破圈 (MCP → Studio → 孪生)'}
            </button>
          </nav>

          <div className="flex items-center gap-1.5">
            <a
              href={AUTHOR_X_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="top-contact-x"
              className="hidden lg:inline-flex px-2 py-1 rounded border border-slate-800 bg-slate-900 text-[11px] font-mono text-sky-300 hover:border-sky-400/60"
            >
              X @ZzgTylor
            </a>
            <a
              href="mailto:fiee973939@gmail.com"
              data-testid="top-contact-email"
              className="hidden xl:inline-flex px-2 py-1 rounded border border-slate-800 bg-slate-900 text-[11px] font-mono text-slate-200 hover:border-cyan-400/60"
            >
              fiee973939@gmail.com
            </a>
            <a
              href={AUTHOR_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="top-contact-whatsapp"
              className="hidden 2xl:inline-flex px-2 py-1 rounded border border-slate-800 bg-slate-900 text-[11px] font-mono text-emerald-300 hover:border-emerald-400/60"
            >
              +1 448-442-6128
            </a>
            <a
              href="./models/bess-station.glb"
              download="bess-50mw-100mwh-pascal.glb"
              className="hidden md:inline-flex px-2 py-1 rounded border border-slate-800 bg-slate-900 text-[11px] font-mono text-emerald-300 hover:border-emerald-500/60"
            >
              {lang === 'en' ? 'Download GLB (3.5MB)' : '下载 GLB (3.5MB)'}
            </a>
            <button
              type="button"
              onClick={() => setKiosk(true)}
              className="px-2 py-1 rounded border border-slate-800 bg-slate-900 text-[11px] text-slate-300 hover:border-slate-600 cursor-pointer"
            >
              {lang === 'en' ? 'Fullscreen Kiosk' : '纯净全屏'}
            </button>
          </div>
        </header>
      )}

      {kiosk && (
        <button
          type="button"
          onClick={() => setKiosk(false)}
          className="fixed top-2.5 right-2.5 z-50 px-2 py-1 rounded bg-slate-950/75 border border-slate-700/70 text-[11px] text-slate-300 hover:text-white backdrop-blur cursor-pointer"
        >
          {lang === 'en' ? 'Show Portfolio Bar' : '显示作品集切换栏'}
        </button>
      )}

      <main className="relative flex-1 min-h-0 w-full overflow-hidden">
        <Suspense
          fallback={
            <div className="flex h-full w-full items-center justify-center bg-slate-950 text-slate-400 font-mono text-xs">
              Loading 3D Track View...
            </div>
          }
        >
          {track === 'a' && <TrackAEngineeringView sceneData={sceneData} />}
          {track === 'b' && (
            <TrackBShowroomView
              sceneData={sceneData}
              studioMedia={studioMedia}
              pascalViewerUrl={pascalViewerUrl}
              externalLang={lang}
              onLangChange={setLang}
            />
          )}
          {track === 'c' && (
            <TrackCViralPipelineView
              sceneData={sceneData}
              studioMedia={studioMedia}
              mcpToolCount={mcpToolCount}
            />
          )}
        </Suspense>
      </main>
    </div>
  )
}
