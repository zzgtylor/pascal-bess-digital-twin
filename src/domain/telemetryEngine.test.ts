import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { computeStationSnapshot } from './telemetryEngine'
import { parsePascalScene } from './pascalSceneParser'
import { COMPLIANCE_CLEARANCE_RULES } from './stationData'

describe('BESS Digital Twin Domain & Pascal Scene Contract', () => {
  it('parses the MCP-generated Pascal scene JSON with all 16 procedural assets and zero missing equipment IDs', () => {
    const raw = JSON.parse(
      fs.readFileSync(
        path.resolve(__dirname, '../../public/data/bess-station-build.json'),
        'utf8'
      )
    )
    const scene = parsePascalScene(raw)
    expect(scene.nodeCount).toBeGreaterThanOrEqual(45)
    expect(scene.walls.length).toBe(8)
    expect(scene.fences.length).toBe(4)
    expect(scene.proceduralItems.length).toBe(16)

    const mappedIds = scene.proceduralItems.map((i) => i.equipmentId).filter(Boolean)
    expect(mappedIds.length).toBe(12)
    expect(mappedIds).toContain('BESS-A1')
    expect(mappedIds).toContain('BESS-B4')
    expect(mappedIds).toContain('PCS-TX-A1')
    expect(mappedIds).toContain('PCS-TX-B2')
  })

  it('satisfies all GB 51048 and NFPA 855 fire clearance thresholds', () => {
    for (const rule of COMPLIANCE_CLEARANCE_RULES) {
      expect(rule.measuredM).toBeGreaterThanOrEqual(rule.requiredMinM)
    }
  })

  it('enforces hardware SOP lockout on thermal runaway and insulation faults', () => {
    const normal = computeStationSnapshot('NONE', 0)
    expect(normal.activeSeverity).toBe('normal')
    expect(normal.totalActivePowerMw).toBeGreaterThan(45)

    const imd = computeStationSnapshot('INSULATION_LOW', 2, new Set(['ins-3']))
    expect(imd.telemetryById['BESS-B2'].dcContactorClosed).toBe(false)
    expect(imd.telemetryById['BESS-B2'].insulationOhmPerVolt).toBeLessThan(75)
    const imdResetStep = imd.sopChecklist.find((s) => s.id === 'ins-3')
    expect(imdResetStep?.completed).toBe(false)
    expect(imdResetStep?.lockedReasonZh).toContain('68 kΩ')

    const runaway = computeStationSnapshot('THERMAL_RUNAWAY', 4, new Set(['tr-4']))
    expect(runaway.activeSeverity).toBe('critical')
    expect(runaway.telemetryById['BESS-A2'].fireAgentReleased).toBe(true)
    expect(runaway.telemetryById['BESS-A2'].dcContactorClosed).toBe(false)
    expect(runaway.telemetryById['PCS-TX-A1'].acBreakerClosed).toBe(false)
    const reEntryGate = runaway.sopChecklist.find((s) => s.id === 'tr-4')
    expect(reEntryGate?.completed).toBe(false)
    expect(reEntryGate?.lockedReasonEn).toContain('DO NOT OPEN')
  })

  it('de-energizes the entire North 35kV feeder (PCS-TX-A1, PCS-TX-A2, BESS-A1..A4) when QF01 trips on THERMAL_RUNAWAY', () => {
    const runaway = computeStationSnapshot('THERMAL_RUNAWAY', 0)
    for (const northUnit of ['BESS-A1', 'BESS-A2', 'BESS-A3', 'BESS-A4', 'PCS-TX-A1', 'PCS-TX-A2'] as const) {
      expect(runaway.telemetryById[northUnit].powerKw).toBe(0)
      expect(runaway.telemetryById[northUnit].acBreakerClosed).toBe(false)
    }
    const southPowerMw =
      (runaway.telemetryById['BESS-B1'].powerKw +
        runaway.telemetryById['BESS-B2'].powerKw +
        runaway.telemetryById['BESS-B3'].powerKw +
        runaway.telemetryById['BESS-B4'].powerKw) /
      1000
    expect(runaway.totalActivePowerMw).toBeCloseTo(southPowerMw, 2)
    expect(runaway.totalActivePowerMw).toBeCloseTo(23.4, 0)
  })
})
