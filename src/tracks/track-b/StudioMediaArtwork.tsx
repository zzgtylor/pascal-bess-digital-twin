import { useEffect, useState } from 'react'
import type { ClimatePresetId, StudioMediaAsset } from '../../domain/types'
import { CLIMATE_SCENARIOS, SHOWROOM_COPY, type ShowroomLang } from './showroomModel'

export interface StudioMediaArtworkProps {
  asset: StudioMediaAsset
  lang: ShowroomLang
  className?: string
  imagePositionClass?: string
  preferVideo?: boolean
  showHudOverlay?: boolean
  showVideoControls?: boolean
}

function ArchitecturalClimateSvg({ climate }: { climate: ClimatePresetId }) {
  if (climate === 'desert') {
    return (
      <svg
        viewBox="0 0 1280 720"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="desert-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1c1108" />
            <stop offset="38%" stopColor="#5c2d12" />
            <stop offset="72%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#fde68a" />
          </linearGradient>
          <radialGradient id="desert-sun" cx="78%" cy="32%" r="36%">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.96" />
            <stop offset="28%" stopColor="#fbbf24" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="desert-sand" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#78350f" />
            <stop offset="50%" stopColor="#92400e" />
            <stop offset="100%" stopColor="#451a03" />
          </linearGradient>
          <linearGradient id="cabin-lit-warm" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="65%" stopColor="#fed7aa" />
            <stop offset="100%" stopColor="#9a3412" />
          </linearGradient>
        </defs>

        <rect width="1280" height="720" fill="url(#desert-sky)" />
        <rect width="1280" height="720" fill="url(#desert-sun)" />

        <path
          d="M0 430 Q260 368 540 412 T1060 385 L1280 410 L1280 720 L0 720 Z"
          fill="#7c2d12"
          opacity="0.55"
        />
        <path
          d="M0 468 Q340 422 700 456 T1280 438 L1280 720 L0 720 Z"
          fill="url(#desert-sand)"
        />

        <polygon points="110,645 360,485 1040,485 1210,645" fill="#292524" stroke="#f59e0b" strokeOpacity="0.35" strokeWidth="2" />
        <polygon points="165,625 380,500 1005,500 1155,625" fill="#1c1917" />

        {[0, 1, 2, 3].map((idx) => {
          const x = 250 + idx * 175
          const y = 448
          return (
            <g key={`north-${idx}`}>
              <polygon
                points={`${x + 12},${y + 72} ${x + 165},${y + 72} ${x + 135},${y + 86} ${x - 18},${y + 86}`}
                fill="#0c0a09"
                opacity="0.52"
              />
              <rect
                x={x}
                y={y}
                width="136"
                height="72"
                rx="3"
                fill="url(#cabin-lit-warm)"
                stroke="#78350f"
                strokeWidth="1.5"
              />
              {[0, 1, 2, 3, 4, 5, 6].map((rib) => (
                <line
                  key={rib}
                  x1={x + 16 + rib * 17}
                  y1={y + 8}
                  x2={x + 16 + rib * 17}
                  y2={y + 64}
                  stroke="#94a3b8"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
              ))}
              <rect x={x + 108} y={y + 10} width="20" height="52" fill="#1e293b" rx="2" />
              <circle cx={x + 12} cy={y + 12} r="3.5" fill="#10b981" />
            </g>
          )
        })}

        {[0, 1, 2, 3].map((idx) => {
          const x = 205 + idx * 192
          const y = 528
          return (
            <g key={`south-${idx}`}>
              <polygon
                points={`${x + 14},${y + 82} ${x + 185},${y + 82} ${x + 152},${y + 98} ${x - 20},${y + 98}`}
                fill="#0c0a09"
                opacity="0.58"
              />
              <rect
                x={x}
                y={y}
                width="150"
                height="82"
                rx="3"
                fill="url(#cabin-lit-warm)"
                stroke="#78350f"
                strokeWidth="1.6"
              />
              {[0, 1, 2, 3, 4, 5, 6, 7].map((rib) => (
                <line
                  key={rib}
                  x1={x + 16 + rib * 16}
                  y1={y + 9}
                  x2={x + 16 + rib * 16}
                  y2={y + 73}
                  stroke="#64748b"
                  strokeOpacity="0.4"
                  strokeWidth="1.5"
                />
              ))}
              <rect x={x + 118} y={y + 12} width="24" height="58" fill="#0f172a" rx="2" />
              <circle cx={x + 13} cy={y + 14} r="4" fill="#34d399" />
            </g>
          )
        })}

        <g opacity="0.85">
          <line x1="1040" y1="330" x2="1040" y2="495" stroke="#fde68a" strokeWidth="3" />
          <line x1="1010" y1="352" x2="1070" y2="352" stroke="#fde68a" strokeWidth="2.5" />
          <line x1="1018" y1="378" x2="1062" y2="378" stroke="#fde68a" strokeWidth="2" />
          <path d="M1070 352 Q1175 395 1280 348" fill="none" stroke="#fed7aa" strokeOpacity="0.55" strokeWidth="1.5" />
        </g>

        <rect width="1280" height="720" fill="#f59e0b" opacity="0.06" />
      </svg>
    )
  }

  if (climate === 'rainyNight') {
    return (
      <svg
        viewBox="0 0 1280 720"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="nordic-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#020617" />
            <stop offset="52%" stopColor="#0b1736" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>
          <linearGradient id="wet-asphalt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="45%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
          <radialGradient id="flood-cone" cx="50%" cy="0%" r="90%">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.62" />
            <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1280" height="720" fill="url(#nordic-sky)" />

        <path
          d="M0 445 L180 392 L390 432 L640 376 L920 430 L1140 388 L1280 425 L1280 490 L0 490 Z"
          fill="#091226"
        />

        <rect x="0" y="472" width="1280" height="248" fill="url(#wet-asphalt)" />

        {[210, 640, 1060].map((mx) => (
          <g key={mx}>
            <polygon points={`${mx},275 ${mx - 190},635 ${mx + 190},635`} fill="url(#flood-cone)" />
            <line x1={mx} y1="275" x2={mx} y2="510" stroke="#94a3b8" strokeWidth="3" />
            <rect x={mx - 14} y="268" width="28" height="8" rx="2" fill="#f8fafc" />
          </g>
        ))}

        {[0, 1, 2, 3].map((idx) => {
          const x = 215 + idx * 212
          const y = 486
          return (
            <g key={`night-cabin-${idx}`}>
              <rect
                x={x}
                y={y + 84}
                width="164"
                height="58"
                fill="#38bdf8"
                opacity="0.13"
              />
              <rect
                x={x}
                y={y}
                width="164"
                height="84"
                rx="3"
                fill="#cbd5e1"
                stroke="#38bdf8"
                strokeOpacity="0.55"
                strokeWidth="1.5"
              />
              {[0, 1, 2, 3, 4, 5, 6, 7].map((rib) => (
                <line
                  key={rib}
                  x1={x + 18 + rib * 17}
                  y1={y + 10}
                  x2={x + 18 + rib * 17}
                  y2={y + 74}
                  stroke="#475569"
                  strokeWidth="1.5"
                />
              ))}
              <rect x={x + 128} y={y + 12} width="26" height="60" fill="#0f172a" rx="2" />
              <circle cx={x + 16} cy={y + 15} r="4.5" fill="#10b981" />
              <circle cx={x + 16} cy={y + 15} r="11" fill="#10b981" opacity="0.28" />
              <rect x={x + 12} y={y + 92} width="10" height="36" fill="#10b981" opacity="0.25" />
            </g>
          )
        })}

        <g stroke="#bae6fd" strokeOpacity="0.2" strokeWidth="1">
          {Array.from({ length: 34 }).map((_, i) => {
            const rx = (i * 41) % 1280
            const ry = (i * 53) % 520
            return <line key={i} x1={rx} y1={ry} x2={rx - 18} y2={ry + 68} />
          })}
        </g>
      </svg>
    )
  }

  return (
    <svg
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="coastal-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#082f49" />
          <stop offset="48%" stopColor="#0e7490" />
          <stop offset="78%" stopColor="#67e8f9" />
          <stop offset="100%" stopColor="#ecfeff" />
        </linearGradient>
        <linearGradient id="ocean-band" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0f766e" />
          <stop offset="50%" stopColor="#155e75" />
          <stop offset="100%" stopColor="#164e63" />
        </linearGradient>
      </defs>

      <rect width="1280" height="720" fill="url(#coastal-sky)" />
      <rect x="0" y="420" width="1280" height="65" fill="url(#ocean-band)" opacity="0.82" />
      <rect x="0" y="455" width="1280" height="40" fill="#e0f2fe" opacity="0.26" />
      <rect x="0" y="478" width="1280" height="242" fill="#1e293b" />

      {[920, 1030, 1135].map((tx, idx) => (
        <g key={tx} stroke="#e0f2fe" strokeOpacity="0.72" strokeWidth="2" fill="none">
          <line x1={tx} y1={335 + idx * 8} x2={tx} y2="424" />
          <line x1={tx} y1={335 + idx * 8} x2={tx - 24} y2={316 + idx * 8} />
          <line x1={tx} y1={335 + idx * 8} x2={tx + 26} y2={322 + idx * 8} />
          <line x1={tx} y1={335 + idx * 8} x2={tx + 3} y2={364 + idx * 8} />
        </g>
      ))}

      <rect
        x="120"
        y="436"
        width="210"
        height="132"
        rx="4"
        fill="#e2e8f0"
        stroke="#2dd4bf"
        strokeWidth="1.8"
      />
      <rect x="142" y="462" width="76" height="34" fill="#0ea5e9" opacity="0.45" rx="2" />
      <rect x="234" y="462" width="74" height="34" fill="#0ea5e9" opacity="0.45" rx="2" />
      <rect x="120" y="436" width="210" height="12" fill="#0f766e" />

      {[0, 1, 2, 3].map((idx) => {
        const x = 385 + idx * 195
        const y = 492
        return (
          <g key={`coastal-cabin-${idx}`}>
            <rect
              x={x}
              y={y}
              width="162"
              height="82"
              rx="3"
              fill="#f1f5f9"
              stroke="#14b8a6"
              strokeWidth="1.6"
            />
            <rect x={x} y={y} width="162" height="8" fill="#0d9488" />
            {[0, 1, 2, 3, 4, 5, 6].map((rib) => (
              <line
                key={rib}
                x1={x + 18 + rib * 18}
                y1={y + 14}
                x2={x + 18 + rib * 18}
                y2={y + 74}
                stroke="#94a3b8"
                strokeWidth="1.5"
              />
            ))}
            <rect x={x + 126} y={y + 14} width="26" height="58" fill="#0f172a" rx="2" />
            <circle cx={x + 16} cy={y + 18} r="4" fill="#10b981" />
          </g>
        )
      })}
    </svg>
  )
}

export function StudioMediaArtwork({
  asset,
  lang,
  className = '',
  imagePositionClass = 'object-center',
  preferVideo = false,
  showHudOverlay = true,
  showVideoControls = false,
}: StudioMediaArtworkProps) {
  const [imgState, setImgState] = useState<'loading' | 'loaded' | 'error'>('loading')
  const [videoFailed, setVideoFailed] = useState(false)

  useEffect(() => {
    setImgState('loading')
    setVideoFailed(false)
  }, [asset.id, asset.imageUrl, asset.videoUrl])

  const copy = SHOWROOM_COPY[lang]
  const scenario = CLIMATE_SCENARIOS[asset.climate]
  const shouldRenderVideo = Boolean(preferVideo && asset.videoUrl && !videoFailed)

  return (
    <div className={`relative overflow-hidden bg-slate-950 ${className}`}>
      <div className="absolute inset-0">
        <ArchitecturalClimateSvg climate={asset.climate} />
      </div>

      {imgState !== 'error' && asset.imageUrl && (
        <img
          src={asset.imageUrl}
          alt={lang === 'en' ? asset.titleEn : asset.titleZh}
          onLoad={() => setImgState('loaded')}
          onError={() => setImgState('error')}
          className={`absolute inset-0 h-full w-full object-cover ${imagePositionClass} transition-opacity duration-500 ${
            imgState === 'loaded' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {shouldRenderVideo && (
        <video
          key={asset.videoUrl}
          src={asset.videoUrl}
          autoPlay
          loop
          muted
          playsInline
          controls={showVideoControls}
          onError={() => setVideoFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover ${imagePositionClass}`}
        />
      )}

      {showHudOverlay && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/50">
          <div className="flex items-center justify-between p-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/75 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-100 uppercase backdrop-blur-md">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: scenario.accentHex }}
              />
              {asset.sourceBadge}
            </span>
            <span className="rounded-full border border-white/15 bg-slate-950/75 px-2.5 py-0.5 font-mono text-[10px] text-slate-200 backdrop-blur-md">
              {asset.videoUrl && !videoFailed
                ? copy.studioVideoBadge
                : copy.studioFallbackBadge}
            </span>
          </div>

          <div className="absolute inset-x-0 bottom-0 p-3.5">
            <p className="font-mono text-[10px] tracking-widest text-amber-300/90 uppercase">
              {scenario.code} · {scenario.tempBadge}
            </p>
            <h4 className="mt-0.5 text-sm font-semibold text-white drop-shadow">
              {lang === 'en' ? asset.titleEn : asset.titleZh}
            </h4>
            <p className="mt-0.5 line-clamp-1 text-xs text-slate-300">
              {lang === 'en' ? asset.subtitleEn : asset.subtitleZh}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
