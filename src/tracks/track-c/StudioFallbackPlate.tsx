import { useEffect, useRef } from 'react'
import type { ClimatePresetId } from '../../domain/types'

interface StudioFallbackPlateProps {
  climate: ClimatePresetId
  title: string
  badge: string
}

function drawCabinShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  climate: ClimatePresetId
) {
  const night = climate === 'rainyNight'
  const desert = climate === 'desert'
  ctx.fillStyle = night
    ? 'rgba(2, 6, 23, 0.62)'
    : desert
      ? 'rgba(69, 26, 3, 0.42)'
      : 'rgba(15, 23, 42, 0.32)'
  ctx.beginPath()
  ctx.moveTo(x + 4, y + h)
  ctx.lineTo(x + w + (desert ? 34 : 18), y + h + (desert ? 14 : 10))
  ctx.lineTo(x + w + (desert ? 34 : 18), y + 10)
  ctx.lineTo(x + w, y + 4)
  ctx.closePath()
  ctx.fill()
}

function drawCabinBeacon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  night: boolean
) {
  const bx = x + w - 5
  const by = y - 2
  const radius = night ? 18 : 9
  const beaconGlow = ctx.createRadialGradient(bx, by, 1, bx, by, radius)
  beaconGlow.addColorStop(0, '#34d399')
  beaconGlow.addColorStop(0.4, 'rgba(16, 185, 129, 0.55)')
  beaconGlow.addColorStop(1, 'rgba(16, 185, 129, 0)')
  ctx.fillStyle = beaconGlow
  ctx.beginPath()
  ctx.arc(bx, by, radius, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#6ee7b7'
  ctx.beginPath()
  ctx.arc(bx, by, 2.4, 0, Math.PI * 2)
  ctx.fill()

  if (night) {
    const refl = ctx.createLinearGradient(x, y + h + 2, x, y + h + 32)
    refl.addColorStop(0, 'rgba(186, 230, 253, 0.24)')
    refl.addColorStop(1, 'rgba(15, 23, 42, 0)')
    ctx.fillStyle = refl
    ctx.fillRect(x + 2, y + h + 2, w - 4, 28)
  }
}

function drawCabinIso(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  climate: ClimatePresetId
) {
  const night = climate === 'rainyNight'
  const desert = climate === 'desert'

  drawCabinShadow(ctx, x, y, w, h, climate)

  ctx.fillStyle = night ? '#1e293b' : '#475569'
  ctx.fillRect(x - 3, y + h - 5, w + 6, 6)

  const hullGrad = ctx.createLinearGradient(x, y, x + w, y + h)
  if (night) {
    hullGrad.addColorStop(0, '#cbd5e1')
    hullGrad.addColorStop(0.55, '#94a3b8')
    hullGrad.addColorStop(1, '#475569')
  } else if (desert) {
    hullGrad.addColorStop(0, '#fff7ed')
    hullGrad.addColorStop(0.55, '#fed7aa')
    hullGrad.addColorStop(1, '#cbd5e1')
  } else {
    hullGrad.addColorStop(0, '#f8fafc')
    hullGrad.addColorStop(1, '#cbd5e1')
  }
  ctx.fillStyle = hullGrad
  ctx.fillRect(x, y, w, h - 4)

  ctx.fillStyle = night ? '#0f172a' : '#334155'
  ctx.fillRect(x, y + 2, Math.max(12, w * 0.14), h - 6)

  ctx.strokeStyle = night ? 'rgba(15, 23, 42, 0.55)' : 'rgba(71, 85, 105, 0.38)'
  ctx.lineWidth = 1
  const doorStart = x + w * 0.17
  const doorSpan = (w * 0.78) / 6
  for (let i = 0; i <= 6; i++) {
    const dx = doorStart + i * doorSpan
    ctx.beginPath()
    ctx.moveTo(dx, y + 5)
    ctx.lineTo(dx, y + h - 6)
    ctx.stroke()
  }

  ctx.fillStyle = night ? '#38bdf8' : '#0284c7'
  ctx.fillRect(x + w * 0.15, y + 4, w * 0.83, 3)

  ctx.fillStyle = night ? '#334155' : '#64748b'
  for (let v = 0; v < 4; v++) {
    ctx.fillRect(x + w * 0.2 + v * (w * 0.19), y - 2, w * 0.14, 2.5)
  }

  drawCabinBeacon(ctx, x, y, w, h, night)
}

function drawPcsSkid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  climate: ClimatePresetId
) {
  const night = climate === 'rainyNight'
  ctx.fillStyle = night ? '#1e293b' : '#334155'
  ctx.fillRect(x - 2, y + h - 4, w + 4, 5)

  ctx.fillStyle = night ? '#94a3b8' : '#e2e8f0'
  ctx.fillRect(x, y + 3, w * 0.46, h - 7)
  ctx.fillStyle = '#f59e0b'
  ctx.fillRect(x + 2, y + 5, w * 0.42, 2.5)

  ctx.fillStyle = night ? '#334155' : '#475569'
  ctx.fillRect(x + w * 0.5, y + 1, w * 0.48, h - 5)

  ctx.fillStyle = '#b45309'
  for (let b = 0; b < 3; b++) {
    ctx.fillRect(x + w * 0.58 + b * 9, y - 5, 3, 6)
  }
}

function drawSkyAndHorizon(ctx: CanvasRenderingContext2D, W: number, H: number, climate: ClimatePresetId) {
  const night = climate === 'rainyNight'
  const desert = climate === 'desert'

  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.46)
  if (desert) {
    sky.addColorStop(0, '#431407')
    sky.addColorStop(0.45, '#9a3412')
    sky.addColorStop(0.82, '#ea580c')
    sky.addColorStop(1, '#fdba74')
  } else if (night) {
    sky.addColorStop(0, '#020617')
    sky.addColorStop(0.55, '#09122c')
    sky.addColorStop(1, '#172554')
  } else {
    sky.addColorStop(0, '#0c4a6e')
    sky.addColorStop(0.55, '#0284c7')
    sky.addColorStop(1, '#bae6fd')
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H * 0.46)

  if (desert) {
    const sun = ctx.createRadialGradient(W * 0.82, H * 0.22, 12, W * 0.82, H * 0.22, 340)
    sun.addColorStop(0, 'rgba(255, 247, 237, 0.96)')
    sun.addColorStop(0.18, 'rgba(253, 186, 116, 0.72)')
    sun.addColorStop(0.55, 'rgba(234, 88, 12, 0.22)')
    sun.addColorStop(1, 'rgba(234, 88, 12, 0)')
    ctx.fillStyle = sun
    ctx.fillRect(0, 0, W, H * 0.55)
  }

  ctx.fillStyle = desert ? '#7c2d12' : night ? '#0b1120' : '#1e3a5f'
  ctx.beginPath()
  ctx.moveTo(0, H * 0.44)
  ctx.quadraticCurveTo(W * 0.22, H * 0.36, W * 0.46, H * 0.42)
  ctx.quadraticCurveTo(W * 0.74, H * 0.35, W, H * 0.43)
  ctx.lineTo(W, H * 0.5)
  ctx.lineTo(0, H * 0.5)
  ctx.closePath()
  ctx.fill()

  const ground = ctx.createLinearGradient(0, H * 0.43, 0, H)
  if (desert) {
    ground.addColorStop(0, '#9a5833')
    ground.addColorStop(0.5, '#783f21')
    ground.addColorStop(1, '#43200f')
  } else if (night) {
    ground.addColorStop(0, '#090f1f')
    ground.addColorStop(0.5, '#0b1326')
    ground.addColorStop(1, '#040814')
  } else {
    ground.addColorStop(0, '#334155')
    ground.addColorStop(1, '#0f172a')
  }
  ctx.fillStyle = ground
  ctx.fillRect(0, H * 0.43, W, H * 0.57)
}

function drawCompoundYardAndFireLane(ctx: CanvasRenderingContext2D, W: number, H: number, climate: ClimatePresetId) {
  const night = climate === 'rainyNight'
  const desert = climate === 'desert'

  ctx.fillStyle = night ? '#111c33' : desert ? '#3f3a36' : '#27364a'
  ctx.beginPath()
  ctx.moveTo(W * 0.16, H * 0.48)
  ctx.lineTo(W * 0.86, H * 0.48)
  ctx.lineTo(W * 0.95, H * 0.89)
  ctx.lineTo(W * 0.05, H * 0.89)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = night ? '#17233b' : desert ? '#57534e' : '#334155'
  ctx.beginPath()
  ctx.moveTo(W * 0.22, H * 0.515)
  ctx.lineTo(W * 0.81, H * 0.515)
  ctx.lineTo(W * 0.88, H * 0.84)
  ctx.lineTo(W * 0.12, H * 0.84)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = night ? '#0b1324' : '#1e293b'
  ctx.fillRect(W * 0.15, H * 0.655, W * 0.72, H * 0.045)

  ctx.strokeStyle = night ? 'rgba(250, 204, 21, 0.5)' : 'rgba(251, 191, 36, 0.65)'
  ctx.lineWidth = 2
  ctx.setLineDash([16, 14])
  ctx.beginPath()
  ctx.moveTo(W * 0.17, H * 0.677)
  ctx.lineTo(W * 0.85, H * 0.677)
  ctx.stroke()
  ctx.setLineDash([])
}

function drawUtilityBuildingsAndArrays(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  climate: ClimatePresetId
) {
  const night = climate === 'rainyNight'
  const desert = climate === 'desert'

  ctx.fillStyle = night ? '#334155' : desert ? '#e7e5e4' : '#cbd5e1'
  ctx.fillRect(W * 0.16, H * 0.51, 165, 86)
  ctx.fillStyle = '#0284c7'
  ctx.fillRect(W * 0.16, H * 0.51, 165, 7)
  ctx.fillStyle = night ? '#7dd3fc' : '#38bdf8'
  ctx.fillRect(W * 0.18, H * 0.545, 52, 18)
  ctx.fillRect(W * 0.22, H * 0.545, 42, 18)

  ctx.fillStyle = night ? '#334155' : desert ? '#e7e5e4' : '#cbd5e1'
  ctx.fillRect(W * 0.13, H * 0.705, 145, 78)
  ctx.fillStyle = '#dc2626'
  ctx.fillRect(W * 0.13, H * 0.705, 145, 7)

  const rows = [
    { y: H * 0.525, w: 128, h: 42, x1: W * 0.33, x2: W * 0.5, pcsX: W * 0.7 },
    { y: H * 0.59, w: 136, h: 45, x1: W * 0.32, x2: W * 0.505, pcsX: W * 0.715 },
    { y: H * 0.715, w: 148, h: 50, x1: W * 0.3, x2: W * 0.51, pcsX: W * 0.735 },
    { y: H * 0.79, w: 160, h: 54, x1: W * 0.285, x2: W * 0.515, pcsX: W * 0.755 },
  ]
  for (const r of rows) {
    drawCabinIso(ctx, r.x1, r.y, r.w, r.h, climate)
    drawCabinIso(ctx, r.x2, r.y, r.w, r.h, climate)
    drawPcsSkid(ctx, r.pcsX, r.y - 2, r.w * 0.88, r.h + 4, climate)
  }
}

function drawFloodlightMastsAndWeather(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  climate: ClimatePresetId
) {
  const night = climate === 'rainyNight'
  const desert = climate === 'desert'

  const masts = [
    [W * 0.17, H * 0.49],
    [W * 0.84, H * 0.49],
    [W * 0.08, H * 0.86],
    [W * 0.91, H * 0.86],
  ]
  for (const [mx, my] of masts) {
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(mx, my)
    ctx.lineTo(mx, my - 92)
    ctx.stroke()

    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(mx - 10, my - 95, 20, 5)

    if (night) {
      const cone = ctx.createRadialGradient(mx, my - 92, 4, mx, my - 10, 260)
      cone.addColorStop(0, 'rgba(224, 242, 254, 0.85)')
      cone.addColorStop(0.25, 'rgba(125, 211, 252, 0.22)')
      cone.addColorStop(1, 'rgba(14, 165, 233, 0)')
      ctx.fillStyle = cone
      ctx.beginPath()
      ctx.moveTo(mx - 12, my - 92)
      ctx.lineTo(mx - 190, my + 40)
      ctx.lineTo(mx + 190, my + 40)
      ctx.lineTo(mx + 12, my - 92)
      ctx.closePath()
      ctx.fill()
    }
  }

  if (night) {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.16)'
    ctx.lineWidth = 1.1
    for (let i = 0; i < 180; i++) {
      const rx = (i * 97) % W
      const ry = (i * 53) % H
      ctx.beginPath()
      ctx.moveTo(rx, ry)
      ctx.lineTo(rx - 12, ry + 34)
      ctx.stroke()
    }
  } else if (desert) {
    const haze = ctx.createLinearGradient(0, H * 0.35, 0, H * 0.58)
    haze.addColorStop(0, 'rgba(251, 146, 60, 0)')
    haze.addColorStop(0.5, 'rgba(253, 186, 116, 0.14)')
    haze.addColorStop(1, 'rgba(251, 146, 60, 0)')
    ctx.fillStyle = haze
    ctx.fillRect(0, H * 0.35, W, H * 0.25)
  }

  const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.28, W / 2, H / 2, W * 0.65)
  vig.addColorStop(0, 'rgba(0,0,0,0)')
  vig.addColorStop(1, 'rgba(2,6,23,0.46)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, W, H)
}

export function StudioFallbackPlate({ climate, title, badge }: StudioFallbackPlateProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = 1600
    const H = 900
    canvas.width = W
    canvas.height = H

    drawSkyAndHorizon(ctx, W, H, climate)
    drawCompoundYardAndFireLane(ctx, W, H, climate)
    drawUtilityBuildingsAndArrays(ctx, W, H, climate)
    drawFloodlightMastsAndWeather(ctx, W, H, climate)
  }, [climate, title, badge])

  return (
    <canvas
      ref={canvasRef}
      aria-label={`${title} (${badge})`}
      className="h-full w-full object-cover select-none"
    />
  )
}
