import { describe, expect, it } from 'vitest'
import { computeStationSnapshot } from '../../domain/telemetryEngine'
import {
  AGENT_ENGINEERING_PROMPT,
  evaluateReelTimeline,
  formatReelTimecode,
  MCP_TRACE_STEPS,
  REEL_DURATION_SEC,
  shouldAutoplayReel,
} from './trackCPipelineMachine'

describe('Track C 30-second viral reel timeline state machine', () => {
  it('progresses Stage 1 (0-9s) in whitebox mode from overview to zoneA and ticks to 39/39 MCP calls with 0 issues', () => {
    const t0 = evaluateReelTimeline(0)
    expect(t0.stage).toBe(1)
    expect(t0.renderStyle).toBe('whitebox')
    expect(t0.cameraWaypoint).toBe('overview')
    expect(t0.faultScenario).toBe('NONE')
    expect(t0.timecodeLabel).toBe('00:00 / 00:30')
    expect(t0.visibleMcpCalls).toBe(1)

    const t5 = evaluateReelTimeline(5.2)
    expect(t5.stage).toBe(1)
    expect(t5.renderStyle).toBe('whitebox')
    expect(t5.cameraWaypoint).toBe('zoneA')
    expect(t5.visibleMcpCalls).toBeGreaterThan(20)
    expect(t5.visibleMcpCalls).toBeLessThan(39)

    const t85 = evaluateReelTimeline(8.5)
    expect(t85.stage).toBe(1)
    expect(t85.visibleMcpCalls).toBe(39)
    expect(t85.mcpVerifiedZeroIssues).toBe(true)
    expect(MCP_TRACE_STEPS.at(-1)?.cumulativeCalls).toBe(39)
  })

  it('sweeps Stage 2 (9-19s) split curtain from 15% to 85% across Desert Golden Hour and back to 15% across Rainy Night', () => {
    const t9 = evaluateReelTimeline(9)
    expect(t9.stage).toBe(2)
    expect(t9.renderStyle).toBe('showroom')
    expect(t9.climate).toBe('desert')
    expect(t9.cameraWaypoint).toBe('overview')
    expect(t9.curtainPct).toBeCloseTo(15, 1)
    expect(t9.faultScenario).toBe('NONE')

    const t115 = evaluateReelTimeline(11.5)
    expect(t115.stage).toBe(2)
    expect(t115.climate).toBe('desert')
    expect(t115.curtainPct).toBeCloseTo(50, 1)

    const t14 = evaluateReelTimeline(14)
    expect(t14.stage).toBe(2)
    expect(t14.climate).toBe('rainyNight')
    expect(t14.curtainPct).toBeCloseTo(85, 1)

    const t165 = evaluateReelTimeline(16.5)
    expect(t165.stage).toBe(2)
    expect(t165.climate).toBe('rainyNight')
    expect(t165.curtainPct).toBeCloseTo(50, 1)

    const t189 = evaluateReelTimeline(18.99)
    expect(t189.stage).toBe(2)
    expect(t189.climate).toBe('rainyNight')
    expect(t189.curtainPct).toBeLessThan(16)
  })

  it('glides to cabinCloseup in Stage 3 (19-30s) and fires BESS-A2 THERMAL_RUNAWAY at t=21s with CRIT-TR-999 cascade', () => {
    const t195 = evaluateReelTimeline(19.5)
    expect(t195.stage).toBe(3)
    expect(t195.renderStyle).toBe('engineering')
    expect(t195.cameraWaypoint).toBe('cabinCloseup')
    expect(t195.selectedEquipmentId).toBe('BESS-A2')
    expect(t195.faultScenario).toBe('NONE')
    expect(t195.tripBannerActive).toBe(false)

    const t21 = evaluateReelTimeline(21)
    expect(t21.stage).toBe(3)
    expect(t21.faultScenario).toBe('THERMAL_RUNAWAY')
    expect(t21.tripBannerActive).toBe(true)
    expect(t21.activeCascadeCount).toBeGreaterThanOrEqual(1)

    const t30 = evaluateReelTimeline(REEL_DURATION_SEC)
    expect(t30.stage).toBe(3)
    expect(t30.faultScenario).toBe('THERMAL_RUNAWAY')
    expect(t30.cameraWaypoint).toBe('cabinCloseup')
    expect(t30.activeCascadeCount).toBe(5)
    expect(t30.timecodeLabel).toBe('00:30 / 00:30')

    const snapshot = computeStationSnapshot(t30.faultScenario, 0)
    const bessA2 = snapshot.telemetryById['BESS-A2']
    expect(bessA2.severity).toBe('critical')
    expect(bessA2.activeAlarmCode).toBe('CRIT-TR-999')
    expect(bessA2.maxCellTempC).toBeGreaterThanOrEqual(138.6)
    expect(bessA2.h2Ppm).toBeGreaterThanOrEqual(340)
    expect(bessA2.dcContactorClosed).toBe(false)
    expect(bessA2.fireAgentReleased).toBe(true)
    expect(snapshot.protectionTimeline.map((e) => e.tOffsetMs)).toEqual([0, 18, 82, 210, 650])
  })

  it('detects autoplay=1 query parameters and formats deterministic reel timecodes', () => {
    expect(shouldAutoplayReel('?track=c&autoplay=1')).toBe(true)
    expect(shouldAutoplayReel('autoplay=true')).toBe(true)
    expect(shouldAutoplayReel('?track=c&autoplay=0')).toBe(false)
    expect(shouldAutoplayReel('?track=c')).toBe(false)
    expect(formatReelTimecode(9)).toBe('00:09 / 00:30')
    expect(formatReelTimecode(21.4)).toBe('00:21 / 00:30')
  })

  it('aligns Track C prompt and MCP trace steps to 8 × 12.50MWh = 100.00MWh (50.00MWh per fire zone)', () => {
    const serialized = JSON.stringify({ AGENT_ENGINEERING_PROMPT, MCP_TRACE_STEPS })
    expect(serialized).not.toContain('5.015')
    expect(serialized).not.toContain('40.12')
    expect(serialized).not.toMatch(/\b5MWh\b/)
    expect(AGENT_ENGINEERING_PROMPT).toContain('12.50MWh')
    expect(serialized).toContain('50.00MWh North + 50.00MWh South')
  })
})
