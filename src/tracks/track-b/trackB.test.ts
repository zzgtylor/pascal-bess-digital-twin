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
  buildCustomShowroomRfq,
  normalizeStudioMediaList,
  parseShowroomQueryParams,
  resolveActiveStudioAsset,
  stepCameraWaypoint,
  type CustomRfqInput,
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

  it('reports honest 2720×1530 studio resolution with zero 8K claims and aligns 8 × 12.50 MWh = 100.00 MWh twin-block capacity', () => {
    const serializedCopyAndTables = JSON.stringify({
      copy: SHOWROOM_COPY,
      comparison: COMMERCIAL_COMPARISON_ROWS,
      milestones: DELIVERY_MILESTONES,
    })
    expect(serializedCopyAndTables).not.toMatch(/8K/i)
    expect(SHOWROOM_COPY.en.compareStudioLabel).toContain('2720×1530')
    expect(SHOWROOM_COPY.zh.compareStudioLabel).toContain('2720×1530')
    expect(SHOWROOM_COPY.en.studioFallbackBadge).toContain('2720×1530')
    expect(SHOWROOM_COPY.zh.studioFallbackBadge).toContain('2720×1530')

    expect(WAYPOINT_PITCH_CARDS.zoneA.primaryMetricValue).toContain('12.50 MWh')
    expect(WAYPOINT_PITCH_CARDS.cabinCloseup.headlineEn).toContain('12.50MWh Twin-Block')
    expect(WAYPOINT_PITCH_CARDS.cabinCloseup.headlineZh).toContain('12.50MWh')

    const enFactSheet = buildBidTechnicalFactSheet({
      lang: 'en',
      climate: 'desert',
      generatedAtIso: '2026-12-29T12:00:00.000Z',
    })
    expect(enFactSheet.content).not.toMatch(/8K/i)
    expect(enFactSheet.content).not.toContain('5.015')
    expect(enFactSheet.content).toContain('2720×1530')
    expect(enFactSheet.content).toContain('8 × 12.50 MWh = 100.00 MWh')

    const zhFactSheet = buildBidTechnicalFactSheet({
      lang: 'zh',
      climate: 'rainyNight',
      generatedAtIso: '2026-12-29T12:00:00.000Z',
    })
    expect(zhFactSheet.content).not.toMatch(/8K/i)
    expect(zhFactSheet.content).not.toContain('5.015')
    expect(zhFactSheet.content).toContain('2720×1530')
    expect(zhFactSheet.content).toContain('8 × 12.50 MWh = 100.00 MWh')
  })

  it('builds bilingual Custom 3D Showroom RFQ packets with mailto, wa.me WhatsApp deep link, and markdown filename', () => {
    const sampleInput: CustomRfqInput = {
      companyName: 'Hyperion Grid Storage',
      contactEmailOrWechat: 'bids@hyperion-grid.io',
      projectScale: '100MW / 200MWh',
      targetRegionShow: 'MENA · Middle East Energy',
      deliverySpeed: '48h-rush',
      includeBrandSkin: true,
      notes: 'DWG substation layout ready; booth 4K touch wall needed for Dubai.',
    }

    const whatsappPrefix = ['https:', '', 'wa.me', '16468015872?text='].join('/')

    const enRfq = buildCustomShowroomRfq(sampleInput, 'en')
    expect(enRfq.subject).toContain('Hyperion Grid Storage')
    expect(enRfq.subject).toContain('100MW / 200MWh')
    expect(enRfq.body).toContain('MENA · Middle East Energy')
    expect(enRfq.body).toContain('48-Hour Rush Turnkey Delivery')
    expect(enRfq.body).toContain('2720×1530')
    expect(enRfq.body).toContain('8 × 12.50 MWh = 100.00 MWh')
    expect(enRfq.mailtoHref.startsWith('mailto:fiee973939@gmail.com?subject=')).toBe(true)
    expect(decodeURIComponent(enRfq.mailtoHref)).toContain('Hyperion Grid Storage')
    expect(enRfq.whatsappHref.startsWith(whatsappPrefix)).toBe(true)
    expect(new URL(enRfq.whatsappHref).hostname).toBe('wa.me')
    expect(new URL(enRfq.whatsappHref).pathname).toBe('/16468015872')
    expect(new URL(enRfq.whatsappHref).searchParams.get('text')).toContain('bids@hyperion-grid.io')
    expect(enRfq.filename).toBe('pascal-custom-3d-showroom-rfq-hyperion-grid-storage-en.md')

    const zhRfq = buildCustomShowroomRfq(
      {
        ...sampleInput,
        companyName: '海辰储能',
        deliverySpeed: '5d-standard',
        includeBrandSkin: false,
      },
      'zh'
    )
    expect(zhRfq.subject).toContain('海辰储能')
    expect(zhRfq.body).toContain('5 个工作日标准定制排期')
    expect(zhRfq.body).toContain('标准工业白中性集装箱涂装')
    expect(zhRfq.mailtoHref.startsWith('mailto:fiee973939@gmail.com?subject=')).toBe(true)
    expect(zhRfq.whatsappHref.startsWith(whatsappPrefix)).toBe(true)
    expect(new URL(zhRfq.whatsappHref).searchParams.get('text')).toContain('海辰储能')
    expect(zhRfq.filename).toMatch(/^pascal-custom-3d-showroom-rfq-.*-zh\.md$/)
  })

  it('eliminates stale 5MWh cabin waypoint labels, 8k prompt strings, and unrouted demo mailto domains', () => {
    expect(CAMERA_WAYPOINTS.cabinCloseup.labelEn).toContain('12.50MWh')
    expect(CAMERA_WAYPOINTS.cabinCloseup.labelZh).toContain('12.50MWh')
    expect(CAMERA_WAYPOINTS.cabinCloseup.labelEn).not.toContain('5MWh')
    expect(JSON.stringify(DEFAULT_STUDIO_MEDIA)).not.toMatch(/\b8k\b/i)

    const enFactSheet = buildBidTechnicalFactSheet({
      lang: 'en',
      climate: 'desert',
      generatedAtIso: '2026-12-29T12:00:00.000Z',
    })
    expect(enFactSheet.content).not.toMatch(/\b5MWh\b/)

    const rfq = buildCustomShowroomRfq(
      {
        companyName: 'GridPeak Energy',
        contactEmailOrWechat: 'sales@gridpeak.example',
        projectScale: '50MW / 100MWh',
        targetRegionShow: 'Europe · Intersolar Munich',
        deliverySpeed: '48h-rush',
        includeBrandSkin: true,
        notes: '',
      },
      'en'
    )
    const expectedWhatsappPrefix = ['https:', '', 'wa.me', '16468015872?text='].join('/')
    expect(rfq.mailtoHref.startsWith('mailto:fiee973939@gmail.com?subject=')).toBe(true)
    expect(rfq.whatsappHref.startsWith(expectedWhatsappPrefix)).toBe(true)
  })

  it('includes @ZzgTylor X profile contact in exported Bid Fact Sheet and Custom Showroom RFQ markdown', () => {
    const enSheet = buildBidTechnicalFactSheet({
      lang: 'en',
      climate: 'desert',
      generatedAtIso: '2026-12-29T12:00:00.000Z',
    })
    const zhSheet = buildBidTechnicalFactSheet({
      lang: 'zh',
      climate: 'desert',
      generatedAtIso: '2026-12-29T12:00:00.000Z',
    })
    expect(enSheet.content).toContain('@ZzgTylor')
    expect(enSheet.content).toContain('x.com/ZzgTylor')
    expect(zhSheet.content).toContain('@ZzgTylor')

    const rfqEn = buildCustomShowroomRfq(
      {
        companyName: 'Solaris Storage',
        contactEmailOrWechat: 'team@solaris.example',
        projectScale: '50MW / 100MWh',
        targetRegionShow: 'North America · RE+',
        deliverySpeed: '48h-rush',
        includeBrandSkin: true,
        notes: '',
      },
      'en'
    )
    expect(rfqEn.body).toContain('@ZzgTylor')
  })
})
