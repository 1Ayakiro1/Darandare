/**
 * Pure helper: computes effective panel widths and main content width from phase, tokens, and user overrides.
 * Ensures main content never goes below minMainContentWidth (by shrinking right panel first, then left).
 */

import type { LayoutPhase } from './layoutPhaseConfig'
import { getPhaseTokens } from './layoutPhaseConfig'

export interface ComputePanelLayoutParams {
  viewportWidth: number
  phase: LayoutPhase
  userLeftPanelWidthOverride?: number
  userRightPanelWidthOverride?: number
  leftPanelMin: number
  leftPanelMax: number
  rightPanelMin: number
  rightPanelMax: number
  /** When false, right panel is not in flow (sheet only); effectiveRightPanelWidth will be 0. */
  rightPanelInFlow: boolean
}

export interface ComputePanelLayoutResult {
  effectiveLeftPanelWidth: number
  effectiveRightPanelWidth: number
  mainContentWidth: number
  leftRailWidth: number
}

/**
 * Computes effective widths for left panel, right panel, and resulting main content width.
 * Applies min/max bounds and then enforces minMainContentWidth by reducing right panel first, then left.
 */
export function computePanelLayout(params: ComputePanelLayoutParams): ComputePanelLayoutResult {
  const {
    viewportWidth,
    phase,
    userLeftPanelWidthOverride,
    userRightPanelWidthOverride,
    leftPanelMin,
    leftPanelMax,
    rightPanelMin,
    rightPanelMax,
    rightPanelInFlow,
  } = params

  const tokens = getPhaseTokens(phase)
  const { leftRailWidth, leftPanelDefaultWidth, rightPanelDefaultWidth, minMainContentWidth } = tokens

  let left = userLeftPanelWidthOverride ?? leftPanelDefaultWidth
  left = Math.max(leftPanelMin, Math.min(leftPanelMax, left))

  if (!rightPanelInFlow) {
    const mainContentWidth = viewportWidth - leftRailWidth - left
    return {
      effectiveLeftPanelWidth: left,
      effectiveRightPanelWidth: 0,
      mainContentWidth,
      leftRailWidth,
    }
  }

  let right = userRightPanelWidthOverride ?? rightPanelDefaultWidth
  if (right < rightPanelMin) right = rightPanelDefaultWidth >= rightPanelMin ? rightPanelDefaultWidth : rightPanelMin
  right = Math.max(rightPanelMin, Math.min(rightPanelMax, right))

  let mainContentWidth = viewportWidth - leftRailWidth - left - right

  if (mainContentWidth < minMainContentWidth) {
    const needToFree = minMainContentWidth - mainContentWidth
    const rightCanReduce = right - rightPanelMin
    if (rightCanReduce >= needToFree) {
      right -= needToFree
      mainContentWidth = minMainContentWidth
    } else {
      right = rightPanelMin
      mainContentWidth = viewportWidth - leftRailWidth - left - right
      if (mainContentWidth < minMainContentWidth) {
        const leftCanReduce = left - leftPanelMin
        const stillNeed = minMainContentWidth - mainContentWidth
        if (leftCanReduce >= stillNeed) {
          left -= stillNeed
        } else {
          left = leftPanelMin
        }
        mainContentWidth = viewportWidth - leftRailWidth - left - right
      }
    }
  }

  return {
    effectiveLeftPanelWidth: left,
    effectiveRightPanelWidth: right,
    mainContentWidth,
    leftRailWidth,
  }
}
