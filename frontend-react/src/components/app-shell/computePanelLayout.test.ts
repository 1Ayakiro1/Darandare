import { describe, it, expect } from 'vitest'
import { computePanelLayout } from './computePanelLayout'
import { LayoutPhase } from './layoutPhaseConfig'

const LEFT_MIN = 200
const LEFT_MAX = 420
const RIGHT_MIN = 240
const RIGHT_MAX = 480

function params(overrides: Partial<Parameters<typeof computePanelLayout>[0]> = {}) {
  return {
    viewportWidth: 1440,
    phase: LayoutPhase.desktopLg,
    leftPanelMin: LEFT_MIN,
    leftPanelMax: LEFT_MAX,
    rightPanelMin: RIGHT_MIN,
    rightPanelMax: RIGHT_MAX,
    rightPanelInFlow: true,
    ...overrides,
  }
}

describe('computePanelLayout', () => {
  describe('when rightPanelInFlow is false', () => {
    it('returns effectiveRightPanelWidth 0 and mainContentWidth = viewport - rail - left', () => {
      const result = computePanelLayout(
        params({ rightPanelInFlow: false, viewportWidth: 1280 })
      )
      expect(result.effectiveRightPanelWidth).toBe(0)
      const expectedMain = 1280 - result.leftRailWidth - result.effectiveLeftPanelWidth
      expect(result.mainContentWidth).toBe(expectedMain)
    })

    it('uses left panel default for phase when no override', () => {
      const result = computePanelLayout(
        params({ rightPanelInFlow: false, viewportWidth: 1280, phase: LayoutPhase.desktopMd })
      )
      expect(result.effectiveRightPanelWidth).toBe(0)
      expect(result.effectiveLeftPanelWidth).toBe(256)
      expect(result.mainContentWidth).toBe(1280 - 80 - 256)
    })
  })

  describe('when rightPanelInFlow is true', () => {
    it('returns effective widths within min/max bounds', () => {
      const result = computePanelLayout(params({ viewportWidth: 1920 }))
      expect(result.effectiveLeftPanelWidth).toBeGreaterThanOrEqual(LEFT_MIN)
      expect(result.effectiveLeftPanelWidth).toBeLessThanOrEqual(LEFT_MAX)
      expect(result.effectiveRightPanelWidth).toBeGreaterThanOrEqual(RIGHT_MIN)
      expect(result.effectiveRightPanelWidth).toBeLessThanOrEqual(RIGHT_MAX)
    })

    it('ensures mainContentWidth >= minMainContentWidth by shrinking right then left when viewport allows', () => {
      const phase = LayoutPhase.desktopLg
      const viewportWidth = 1500
      const result = computePanelLayout(
        params({
          viewportWidth,
          phase,
          rightPanelInFlow: true,
          userLeftPanelWidthOverride: 272,
          userRightPanelWidthOverride: 320,
        })
      )
      expect(result.mainContentWidth).toBeGreaterThanOrEqual(840)
    })

    it('applies user overrides clamped to min/max', () => {
      const result = computePanelLayout(
        params({
          viewportWidth: 1920,
          userLeftPanelWidthOverride: 300,
          userRightPanelWidthOverride: 400,
        })
      )
      expect(result.effectiveLeftPanelWidth).toBe(300)
      expect(result.effectiveRightPanelWidth).toBe(400)
    })

    it('clamps left override to leftPanelMax', () => {
      const result = computePanelLayout(
        params({ viewportWidth: 1920, userLeftPanelWidthOverride: 500 })
      )
      expect(result.effectiveLeftPanelWidth).toBe(LEFT_MAX)
    })

    it('clamps right override to rightPanelMax', () => {
      const result = computePanelLayout(
        params({ viewportWidth: 1920, userRightPanelWidthOverride: 600 })
      )
      expect(result.effectiveRightPanelWidth).toBe(RIGHT_MAX)
    })

    it('returns correct mainContentWidth when viewport fits all panels', () => {
      const viewportWidth = 1920
      const result = computePanelLayout(params({ viewportWidth }))
      const expectedMain = viewportWidth - result.leftRailWidth - result.effectiveLeftPanelWidth - result.effectiveRightPanelWidth
      expect(result.mainContentWidth).toBe(expectedMain)
    })

    it('includes leftRailWidth in result', () => {
      const result = computePanelLayout(params())
      expect(result.leftRailWidth).toBe(80)
    })
  })

  describe('edge cases', () => {
    it('viewport at phase boundary 1280 with both panels in flow', () => {
      const result = computePanelLayout(
        params({ viewportWidth: 1280, phase: LayoutPhase.desktopMd })
      )
      expect(result.effectiveRightPanelWidth).toBeGreaterThanOrEqual(RIGHT_MIN)
      expect(result.mainContentWidth).toBeGreaterThanOrEqual(760)
    })

    it('very narrow viewport: panels shrink to min, main content is remainder', () => {
      const result = computePanelLayout(
        params({
          viewportWidth: 1200,
          phase: LayoutPhase.desktopMd,
          userLeftPanelWidthOverride: 256,
          userRightPanelWidthOverride: 280,
        })
      )
      expect(result.effectiveLeftPanelWidth).toBe(LEFT_MIN)
      expect(result.effectiveRightPanelWidth).toBe(RIGHT_MIN)
      expect(result.mainContentWidth).toBe(1200 - 80 - LEFT_MIN - RIGHT_MIN)
    })
  })
})
