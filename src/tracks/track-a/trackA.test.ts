import { describe, expect, it } from 'vitest'
import {
  createInitialTrackAState,
  evaluateTrackASnapshot,
  getClearanceAuditRows,
  trackAReducer,
} from './trackAEngine'

describe('Track A Engineering & Safety SOP Digital Twin Engine', () => {
  it('delivers ~46.8MW nominal peak-shaving telemetry in NONE scenario with healthy thresholds', () => {
    const state = createInitialTrackAState()
    const snap = evaluateTrackASnapshot({
      scenario: state.scenario,
      tick: 0,
      completedSopIds: state.completedSopIds,
      fieldPurgeActive: state.fieldPurgeActive,
    })

    expect(snap.activeSeverity).toBe('normal')
    expect(snap.totalActivePowerMw).toBeCloseTo(46.8, 1)
    expect(snap.maxStationTempC).toBeLessThan(35)
    expect(snap.maxStationH2Ppm).toBeLessThan(10)
    expect(snap.minInsulationKOhm).toBeGreaterThan(800)
    expect(snap.minInsulationOhmPerVolt).toBeGreaterThan(600)
    expect(snap.gisBreakers.qf01Closed).toBe(true)
    expect(snap.gisBreakers.qf02Closed).toBe(true)
    expect(snap.fireSystem.fk5112Released).toBe(false)
  })

  it('focuses faulted equipment and camera waypoint on scenario injection and blocks reset_gate while fault persists', () => {
    let state = createInitialTrackAState()
    state = trackAReducer(state, {
      type: 'INJECT_SCENARIO',
      scenario: 'THERMAL_RUNAWAY',
    })

    expect(state.selectedId).toBe('BESS-A2')
    expect(state.cameraWaypoint).toBe('cabinCloseup')
    expect(state.rightTab).toBe('protection_sop')

    const faultSnap = evaluateTrackASnapshot({
      scenario: state.scenario,
      tick: state.tick,
      completedSopIds: state.completedSopIds,
      fieldPurgeActive: state.fieldPurgeActive,
    })

    expect(faultSnap.activeSeverity).toBe('critical')
    expect(faultSnap.telemetryById['BESS-A2'].maxCellTempC).toBeGreaterThanOrEqual(138.6)
    expect(faultSnap.telemetryById['BESS-A2'].h2Ppm).toBeGreaterThanOrEqual(340)
    expect(faultSnap.telemetryById['BESS-A2'].coPpm).toBeGreaterThanOrEqual(410)
    expect(faultSnap.gisBreakers.qf01Closed).toBe(false)
    expect(faultSnap.gisBreakers.qf02Closed).toBe(true)
    expect(faultSnap.fireSystem.fk5112Released).toBe(true)
    expect(faultSnap.protectionTimeline.map((e) => e.tOffsetMs)).toEqual([0, 18, 82, 210, 650])
    expect(faultSnap.resetGateUnlocked).toBe(false)

    const resetItem = faultSnap.sopChecklist.find((i) => i.id === 'tr-4')
    expect(resetItem?.lockedReasonZh).toContain('安全死锁')

    const blockedAttempt = trackAReducer(state, {
      type: 'TOGGLE_SOP_ITEM',
      itemId: 'tr-4',
    })
    expect(blockedAttempt.completedSopIds).not.toContain('tr-4')
  })

  it('unlocks reset_gate and completes full SOP sign-off after Simulate Field Purge & Fault Clearance across all 3 fault modes', () => {
    let trState = trackAReducer(createInitialTrackAState(), {
      type: 'INJECT_SCENARIO',
      scenario: 'THERMAL_RUNAWAY',
    })
    trState = trackAReducer(trState, { type: 'TOGGLE_SOP_ITEM', itemId: 'tr-2' })
    trState = trackAReducer(trState, { type: 'TOGGLE_SOP_ITEM', itemId: 'tr-3' })
    trState = trackAReducer(trState, { type: 'TOGGLE_FIELD_PURGE' })

    const purgedTrSnap = evaluateTrackASnapshot({
      scenario: trState.scenario,
      tick: trState.tick,
      completedSopIds: trState.completedSopIds,
      fieldPurgeActive: trState.fieldPurgeActive,
    })

    const a2 = purgedTrSnap.telemetryById['BESS-A2']
    expect(a2.h2Ppm).toBeLessThan(25)
    expect(a2.deltaTempC).toBeLessThan(2.5)
    expect(a2.insulationKOhm).toBeGreaterThan(650)
    expect(purgedTrSnap.resetGateUnlocked).toBe(true)

    trState = trackAReducer(trState, { type: 'TOGGLE_SOP_ITEM', itemId: 'tr-4' })
    const signedTrSnap = evaluateTrackASnapshot({
      scenario: trState.scenario,
      tick: trState.tick,
      completedSopIds: trState.completedSopIds,
      fieldPurgeActive: trState.fieldPurgeActive,
    })
    expect(signedTrSnap.allSopCompleted).toBe(true)

    const revertedTrState = trackAReducer(trState, { type: 'TOGGLE_FIELD_PURGE' })
    expect(revertedTrState.completedSopIds).not.toContain('tr-4')

    let imdState = trackAReducer(createInitialTrackAState(), {
      type: 'INJECT_SCENARIO',
      scenario: 'INSULATION_LOW',
    })
    expect(imdState.selectedId).toBe('BESS-B2')
    const imdFaultSnap = evaluateTrackASnapshot({
      scenario: imdState.scenario,
      tick: 0,
      completedSopIds: imdState.completedSopIds,
      fieldPurgeActive: false,
    })
    expect(imdFaultSnap.telemetryById['BESS-B2'].insulationKOhm).toBe(68)
    expect(imdFaultSnap.telemetryById['BESS-B2'].insulationOhmPerVolt).toBeLessThan(75)
    expect(imdFaultSnap.telemetryById['BESS-B2'].dcContactorClosed).toBe(false)

    imdState = trackAReducer(imdState, { type: 'TOGGLE_SOP_ITEM', itemId: 'ins-2' })
    imdState = trackAReducer(imdState, { type: 'TOGGLE_FIELD_PURGE' })
    imdState = trackAReducer(imdState, { type: 'TOGGLE_SOP_ITEM', itemId: 'ins-3' })
    const imdRestoredSnap = evaluateTrackASnapshot({
      scenario: imdState.scenario,
      tick: 0,
      completedSopIds: imdState.completedSopIds,
      fieldPurgeActive: imdState.fieldPurgeActive,
    })
    expect(imdRestoredSnap.telemetryById['BESS-B2'].insulationKOhm).toBeGreaterThan(650)
    expect(imdRestoredSnap.telemetryById['BESS-B2'].dcContactorClosed).toBe(true)
    expect(imdRestoredSnap.allSopCompleted).toBe(true)

    let tmsState = trackAReducer(createInitialTrackAState(), {
      type: 'INJECT_SCENARIO',
      scenario: 'THERMAL_GRADIENT',
    })
    expect(tmsState.selectedId).toBe('BESS-A3')
    expect(tmsState.cameraWaypoint).toBe('zoneA')
    tmsState = trackAReducer(tmsState, { type: 'TOGGLE_SOP_ITEM', itemId: 'tg-2' })
    tmsState = trackAReducer(tmsState, { type: 'TOGGLE_FIELD_PURGE' })
    tmsState = trackAReducer(tmsState, { type: 'TOGGLE_SOP_ITEM', itemId: 'tg-3' })
    const tmsRestoredSnap = evaluateTrackASnapshot({
      scenario: tmsState.scenario,
      tick: 0,
      completedSopIds: tmsState.completedSopIds,
      fieldPurgeActive: tmsState.fieldPurgeActive,
    })
    expect(tmsRestoredSnap.telemetryById['BESS-A3'].deltaTempC).toBeLessThan(2.5)
    expect(tmsRestoredSnap.telemetryById['BESS-A3'].powerKw).toBe(5850)
    expect(tmsRestoredSnap.allSopCompleted).toBe(true)
  })

  it('audits all 5 GB 51048 / NFPA 855 spatial clearances and enables 3D rulers + camera framing on click', () => {
    const rows = getClearanceAuditRows()
    expect(rows.map((r) => r.measuredM)).toEqual([4.04, 4.26, 9.16, 6.07, 4.5])
    expect(rows.every((r) => r.passed && r.marginM > 0)).toBe(true)

    let state = createInitialTrackAState()
    expect(state.showComplianceRulers).toBe(false)
    state = trackAReducer(state, {
      type: 'INSPECT_CLEARANCE_RULE',
      ruleId: 'fire-zone-break',
    })
    expect(state.showComplianceRulers).toBe(true)
    expect(state.cameraWaypoint).toBe('fireLane')
    expect(state.rightTab).toBe('spatial_compliance')
  })

  it('reports 0.00 MW on North Feeder QF01 and ~23.4 MW total station power when QF01 86-lockout trips on THERMAL_RUNAWAY', () => {
    const state = trackAReducer(createInitialTrackAState(), {
      type: 'INJECT_SCENARIO',
      scenario: 'THERMAL_RUNAWAY',
    })
    const snap = evaluateTrackASnapshot({
      scenario: state.scenario,
      tick: 0,
      completedSopIds: state.completedSopIds,
      fieldPurgeActive: false,
    })
    expect(snap.gisBreakers.qf01Closed).toBe(false)
    expect(snap.gisBreakers.northFeederMw).toBe(0)
    expect(snap.telemetryById['PCS-TX-A2'].powerKw).toBe(0)
    expect(snap.telemetryById['PCS-TX-A2'].acBreakerClosed).toBe(false)
    expect(snap.totalActivePowerMw).toBeCloseTo(snap.gisBreakers.southFeederMw, 2)
    expect(snap.totalActivePowerMw).toBeLessThan(25)
  })
})
