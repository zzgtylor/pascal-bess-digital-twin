import { describe, expect, it } from 'vitest'
import { CAMERA_WAYPOINTS, DEFAULT_STUDIO_MEDIA } from '../../domain/stationData'
import type { CameraWaypointId, StudioMediaAsset } from '../../domain/types'
import {
  CLIMATE_ORDER,
  CLIMATE_SCENARIOS,
  COMMERCIAL_COMPARISON_ROWS,
  DELIVERY_MILESTONES,
  SHOWROOM_COPY,
  TOUR_WAYPOINT_ORDER,
  WAYPOINT_PITCH_CARDS,
  buildBidTechnicalFactSheet,
  normalizeStudioMediaList,
  parseShowroomQueryParams,
  resolveActiveStudioAsset,
  stepCameraWaypoint,
} from './showroomModel'

describe('Track B Turnkey Presales 3D Showroom Model', () => {
  it('provides complete and distinct zh and en copy across UI bundles, climates, waypoints, and commercial proposal tables', () => {
    const zhKeys = Object.keys(SHOWROOM_COPY.zh).sort()
    const enKeys = Object.keys(SHOWROOM_COPY.en).sort()
    expect(zhKeys).toEqual(enKeys)

    for (const key of zhKeys) {
      const zhVal = SHOWROOM_COPY.zh[key as keyof typeof SHOWROOM_COPY.zh]
      const enVal = SHOWROOM_COPY.en[key as keyof typeof SHOWROOM_COPY.en]
      if (typeof zhVal === 'string' && typeof enVal === 'string') {
        expect(zhVal.trim().length).toBeGreaterThan(0)
        expect(enVal.trim().length).toBeGreaterThan(0)
        expect(zhVal).not.toEqual(enVal)
      } else if (Array.isArray(zhVal) && Array.isArray(enVal)) {
        expect(zhVal.length).toBe(3)
        expect(enVal.length).toBe(3)
      }
    }

    for (const climate of CLIMATE_ORDER) {
      const profile = CLIMATE_SCENARIOS[climate]
      expect(profile.headlineZh.length).toBeGreaterThan(4)
      expect(profile.headlineEn.length).toBeGreaterThan(4)
      expect(profile.headlineZh).not.toEqual(profile.headlineEn)
      expect(profile.kpis).toHaveLength(3)
    }

    for (const row of COMMERCIAL_COMPARISON_ROWS) {
      expect(row.dimensionZh).not.toEqual(row.dimensionEn)
      expect(row.legacyUnityUeZh).not.toEqual(row.legacyUnityUeEn)
      expect(row.pascalTurnkeyZh).not.toEqual(row.pascalTurnkeyEn)
    }

    expect(DELIVERY_MILESTONES).toHaveLength(4)
  })

  it('cycles through all 6 CAMERA_WAYPOINTS in forward and reverse guided tour order and wraps cleanly', () => {
    const domainWaypoints = Object.keys(CAMERA_WAYPOINTS) as CameraWaypointId[]
    expect(TOUR_WAYPOINT_ORDER).toHaveLength(6)
    expect([...TOUR_WAYPOINT_ORDER].sort()).toEqual([...domainWaypoints].sort())

    const visited: CameraWaypointId[] = []
    let cursor: CameraWaypointId = 'overview'
    for (let i = 0; i < TOUR_WAYPOINT_ORDER.length; i++) {
      visited.push(cursor)
      const card = WAYPOINT_PITCH_CARDS[cursor]
      expect(card.waypointId).toBe(cursor)
      expect(card.headlineEn.length).toBeGreaterThan(8)
      expect(card.headlineZh.length).toBeGreaterThan(6)
      cursor = stepCameraWaypoint(cursor, 1)
    }

    expect(visited).toEqual([
      'overview',
      'zoneA',
      'cabinCloseup',
      'pcsSkid',
      'gisControl',
      'fireLane',
    ])
    expect(cursor).toBe('overview')
    expect(stepCameraWaypoint('overview', -1)).toBe('fireLane')
    expect(stepCameraWaypoint('fireLane', -1)).toBe('gisControl')
  })

  it('parses ?lang=en, ?tour=1, and ?climate= query flags for overseas pitch links and automated video capture', () => {
    expect(parseShowroomQueryParams('?lang=en&tour=1&climate=rainyNight')).toEqual({
      lang: 'en',
      autoTour: true,
      climate: 'rainyNight',
    })
    expect(parseShowroomQueryParams('lang=zh&tour=0')).toEqual({
      lang: 'zh',
      autoTour: false,
      climate: null,
    })
    expect(parseShowroomQueryParams('')).toEqual({
      lang: 'zh',
      autoTour: false,
      climate: null,
    })
  })

  it('normalizes studio media with graceful multi-climate fallbacks and preserves video assets', () => {
    const fallbackList = normalizeStudioMediaList([])
    expect(fallbackList).toHaveLength(DEFAULT_STUDIO_MEDIA.length)

    const customWithVideo: StudioMediaAsset = {
      id: 'desert-reel',
      climate: 'desert',
      titleZh: '戈壁航拍演示短片',
      titleEn: 'MENA Desert Drone Flyover',
      subtitleZh: '4K 展台大屏循环流',
      subtitleEn: '4K Booth LED Wall Loop',
      prompt: 'Aerial drone flyover of 100MWh desert BESS',
      imageUrl: '/studio/desert-custom.png',
      videoUrl: '/studio/desert-flyover.mp4',
      sourceBadge: 'Pascal Studio Video',
    }
    const resolved = resolveActiveStudioAsset([customWithVideo], 'desert')
    expect(resolved.id).toBe('desert-reel')
    expect(resolved.videoUrl).toBe('/studio/desert-flyover.mp4')

    const missingClimateResolved = resolveActiveStudioAsset([customWithVideo], 'coastalDawn')
    expect(missingClimateResolved.climate).toBe('coastalDawn')
  })

  it('builds client-side downloadable Bid Technical Fact Sheet markdown in both English and Chinese', () => {
    const enDoc = buildBidTechnicalFactSheet({
      lang: 'en',
      climate: 'desert',
      selectedEquipmentId: 'BESS-A2',
      generatedAtIso: '2026-12-29T12:00:00.000Z',
    })

    expect(enDoc.filename).toBe('pascal-50mw-100mwh-bess-fact-sheet-desert-en.md')
    expect(enDoc.content).toContain('50MW / 100MWh Grid-Scale Liquid-Cooled BESS')
    expect(enDoc.content).toContain('MENA Gobi Desert 48°C High-Ambient Peak Shaving')
    expect(enDoc.content).toContain('ΔT ≤ 2.5°C')
    expect(enDoc.content).toContain('9.16 m')
    expect(enDoc.content).toContain('BESS-A2')
    expect(enDoc.content).toContain('48-Hour Turnkey Custom 3D Showroom vs. Traditional Unity/UE Outsourcing')

    const zhDoc = buildBidTechnicalFactSheet({
      lang: 'zh',
      climate: 'coastalDawn',
      selectedEquipmentId: 'PCS-TX-A1',
      generatedAtIso: '2026-12-29T12:00:00.000Z',
    })

    expect(zhDoc.filename).toBe('pascal-50mw-100mwh-bess-fact-sheet-coastalDawn-zh.md')
    expect(zhDoc.content).toContain('50MW / 100MWh 电网级液冷储能电站')
    expect(zhDoc.content).toContain('沿海高盐雾 C5-M 重防腐晨曦一次调频工况')
    expect(zhDoc.content).toContain('PCS-TX-A1')
    expect(zhDoc.content).toContain('48 小时交钥匙 3D 定制展厅 vs 传统 Unity/UE 外包对比')
  })
})
