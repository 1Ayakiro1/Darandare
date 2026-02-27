/**
 * Layout phase model for AppShell desktop (viewport ≥ 1024px).
 * Single source of truth for phase breakpoints and design tokens (panel widths, min main content).
 * Used by computePanelLayout, AppShellLeftCluster, AppShellRightPanel, and AppShellLayout.
 */

/** Desktop layout phases by viewport width. */
export const enum LayoutPhase {
  /** 1024–1279: compact desktop; right panel not in flow by default (sheet only). */
  desktopSm = 'desktopSm',
  /** 1280–1439: primary desktop. */
  desktopMd = 'desktopMd',
  /** 1440–1679: wide. */
  desktopLg = 'desktopLg',
  /** 1680–1919: very wide. */
  desktopXl = 'desktopXl',
  /** ≥1920: ultra-wide. */
  desktopXxl = 'desktopXxl',
}

/** Viewport breakpoints (px); phase = desktopSm when 1024 ≤ width < 1280, etc. */
export const LAYOUT_PHASE_BREAKPOINTS = {
  minDesktop: 1024,
  sm: 1280,
  md: 1440,
  lg: 1680,
  xl: 1920,
} as const

/** Design tokens per phase: default widths and min main content. */
export interface PhaseTokens {
  leftRailWidth: number
  leftPanelDefaultWidth: number
  rightPanelDefaultWidth: number
  minMainContentWidth: number
}

const PHASE_TOKENS: Record<LayoutPhase, PhaseTokens> = {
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

/**
 * Returns the layout phase for the given viewport width.
 * Below 1024 returns desktopSm (caller should treat as mobile/sheet for right panel).
 */
export function getLayoutPhase(viewportWidth: number): LayoutPhase {
  if (viewportWidth < LAYOUT_PHASE_BREAKPOINTS.minDesktop) return LayoutPhase.desktopSm
  if (viewportWidth < LAYOUT_PHASE_BREAKPOINTS.sm) return LayoutPhase.desktopSm
  if (viewportWidth < LAYOUT_PHASE_BREAKPOINTS.md) return LayoutPhase.desktopMd
  if (viewportWidth < LAYOUT_PHASE_BREAKPOINTS.lg) return LayoutPhase.desktopLg
  if (viewportWidth < LAYOUT_PHASE_BREAKPOINTS.xl) return LayoutPhase.desktopXl
  return LayoutPhase.desktopXxl
}

/** Returns design tokens for the given phase. */
export function getPhaseTokens(phase: LayoutPhase): PhaseTokens {
  return PHASE_TOKENS[phase]
}

/**
 * Minimum phase at which right panel is shown as an in-flow column (desktop layout).
 * For Aetheris: column доступен уже с desktopSm (≥ 1024px); ниже — только Sheet/overlay.
 */
export const RIGHT_PANEL_IN_FLOW_MIN_PHASE = LayoutPhase.desktopSm

/** From this phase up, right panel is always open when content exists (no toggle; panel cannot be closed). */
export const RIGHT_PANEL_ALWAYS_OPEN_MIN_PHASE = LayoutPhase.desktopXl

/** Returns true when phase is at or above min (desktopSm < desktopMd < ... < desktopXxl). */
export function isPhaseAtLeast(phase: LayoutPhase, min: LayoutPhase): boolean {
  return LAYOUT_PHASES.indexOf(phase) >= LAYOUT_PHASES.indexOf(min)
}

/**
 * Returns true when right panel should be part of the in-flow layout column (i.e. visible as a column, with width computed).
 * - No content -> false.
 * - On widths below 1024px (mobile, although phase is also desktopSm) panel is only Sheet/overlay (column gated separately by isMobile in layout).
 * - desktopSm / desktopMd / desktopLg -> depends on rightPanelOpen (user toggle).
 * - From RIGHT_PANEL_ALWAYS_OPEN_MIN_PHASE (desktopXl / desktopXxl) -> true whenever content exists (always open).
 */
export function isRightPanelInFlow(
  phase: LayoutPhase,
  hasContent: boolean,
  rightPanelOpen: boolean
): boolean {
  if (!hasContent) return false
  if (!isPhaseAtLeast(phase, RIGHT_PANEL_IN_FLOW_MIN_PHASE)) return false
  if (isPhaseAtLeast(phase, RIGHT_PANEL_ALWAYS_OPEN_MIN_PHASE)) return true
  return rightPanelOpen
}

/** All phases in order; use for iteration (e.g. storage keys). Const enum has no runtime object. */
export const LAYOUT_PHASES: LayoutPhase[] = [
  LayoutPhase.desktopSm,
  LayoutPhase.desktopMd,
  LayoutPhase.desktopLg,
  LayoutPhase.desktopXl,
  LayoutPhase.desktopXxl,
]
