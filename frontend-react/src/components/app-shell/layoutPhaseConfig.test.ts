import { describe, it, expect } from 'vitest'
import {
  getLayoutPhase,
  getPhaseTokens,
  isRightPanelInFlow,
  LayoutPhase,
  LAYOUT_PHASES,
} from './layoutPhaseConfig'

describe('getLayoutPhase', () => {
  it('returns desktopSm below 1024', () => {
    expect(getLayoutPhase(0)).toBe(LayoutPhase.desktopSm)
    expect(getLayoutPhase(1023)).toBe(LayoutPhase.desktopSm)
  })

  it('returns desktopSm for 1024 to just below 1280', () => {
    expect(getLayoutPhase(1024)).toBe(LayoutPhase.desktopSm)
    expect(getLayoutPhase(1279)).toBe(LayoutPhase.desktopSm)
  })

  it('returns desktopMd for 1280 to just below 1440', () => {
    expect(getLayoutPhase(1280)).toBe(LayoutPhase.desktopMd)
    expect(getLayoutPhase(1439)).toBe(LayoutPhase.desktopMd)
  })

  it('returns desktopLg for 1440 to just below 1680', () => {
    expect(getLayoutPhase(1440)).toBe(LayoutPhase.desktopLg)
    expect(getLayoutPhase(1679)).toBe(LayoutPhase.desktopLg)
  })

  it('returns desktopXl for 1680 to just below 1920', () => {
    expect(getLayoutPhase(1680)).toBe(LayoutPhase.desktopXl)
    expect(getLayoutPhase(1919)).toBe(LayoutPhase.desktopXl)
  })

  it('returns desktopXxl for 1920 and above', () => {
    expect(getLayoutPhase(1920)).toBe(LayoutPhase.desktopXxl)
    expect(getLayoutPhase(2560)).toBe(LayoutPhase.desktopXxl)
  })
})

describe('isRightPanelInFlow', () => {
  it('returns false when there is no content', () => {
    for (const phase of LAYOUT_PHASES) {
      expect(isRightPanelInFlow(phase, false, true)).toBe(false)
      expect(isRightPanelInFlow(phase, false, false)).toBe(false)
    }
  })

  it('returns true for desktopXl and desktopXxl when content exists, regardless of rightPanelOpen', () => {
    expect(isRightPanelInFlow(LayoutPhase.desktopXl, true, false)).toBe(true)
    expect(isRightPanelInFlow(LayoutPhase.desktopXl, true, true)).toBe(true)
    expect(isRightPanelInFlow(LayoutPhase.desktopXxl, true, false)).toBe(true)
    expect(isRightPanelInFlow(LayoutPhase.desktopXxl, true, true)).toBe(true)
  })

  it('returns rightPanelOpen for desktopSm, desktopMd, desktopLg when content exists', () => {
    for (const phase of [LayoutPhase.desktopSm, LayoutPhase.desktopMd, LayoutPhase.desktopLg]) {
      expect(isRightPanelInFlow(phase, true, true)).toBe(true)
      expect(isRightPanelInFlow(phase, true, false)).toBe(false)
    }
  })
})

describe('getPhaseTokens', () => {
  it('returns tokens for each phase with expected shape and values', () => {
    const expected: Record<LayoutPhase, { leftRailWidth: number; leftPanelDefaultWidth: number; rightPanelDefaultWidth: number; minMainContentWidth: number }> = {
      [LayoutPhase.desktopSm]: {
        leftRailWidth: 80,
        leftPanelDefaultWidth: 228,
        rightPanelDefaultWidth: 0,
        minMainContentWidth: 660,
      },
      [LayoutPhase.desktopMd]: {
        leftRailWidth: 80,
        leftPanelDefaultWidth: 256,
        rightPanelDefaultWidth: 280,
        minMainContentWidth: 760,
      },
      [LayoutPhase.desktopLg]: {
        leftRailWidth: 80,
        leftPanelDefaultWidth: 272,
        rightPanelDefaultWidth: 320,
        minMainContentWidth: 840,
      },
      [LayoutPhase.desktopXl]: {
        leftRailWidth: 80,
        leftPanelDefaultWidth: 288,
        rightPanelDefaultWidth: 336,
        minMainContentWidth: 920,
      },
      [LayoutPhase.desktopXxl]: {
        leftRailWidth: 80,
        leftPanelDefaultWidth: 304,
        rightPanelDefaultWidth: 360,
        minMainContentWidth: 1040,
      },
    }

    for (const phase of LAYOUT_PHASES) {
      const tokens = getPhaseTokens(phase)
      expect(tokens).toHaveProperty('leftRailWidth')
      expect(tokens).toHaveProperty('leftPanelDefaultWidth')
      expect(tokens).toHaveProperty('rightPanelDefaultWidth')
      expect(tokens).toHaveProperty('minMainContentWidth')
      expect(tokens.leftRailWidth).toBe(expected[phase].leftRailWidth)
      expect(tokens.leftPanelDefaultWidth).toBe(expected[phase].leftPanelDefaultWidth)
      expect(tokens.rightPanelDefaultWidth).toBe(expected[phase].rightPanelDefaultWidth)
      expect(tokens.minMainContentWidth).toBe(expected[phase].minMainContentWidth)
    }
  })
})
