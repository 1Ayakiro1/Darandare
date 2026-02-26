/**
 * Persistence of user panel width overrides per layout phase.
 * Stored in localStorage; read/write via getPanelOverrides and setPanelOverride.
 */

import { LayoutPhase, LAYOUT_PHASES } from './layoutPhaseConfig'

export const LEFT_PANEL_OVERRIDES_STORAGE_KEY = 'app-shell-left-panel-overrides'
export const RIGHT_PANEL_OVERRIDES_STORAGE_KEY = 'app-shell-right-panel-overrides'

export type PanelOverridesMap = Partial<Record<LayoutPhase, number>>

function readOverrides(key: string): PanelOverridesMap {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(key)
    if (raw == null) return {}
    const parsed = JSON.parse(raw) as unknown
    if (parsed == null || typeof parsed !== 'object') return {}
    const result: PanelOverridesMap = {}
    for (const phase of LAYOUT_PHASES) {
      const v = (parsed as Record<string, unknown>)[phase]
      if (typeof v === 'number' && Number.isFinite(v)) result[phase] = v
    }
    return result
  } catch {
    return {}
  }
}

function writeOverrides(key: string, overrides: PanelOverridesMap) {
  try {
    localStorage.setItem(key, JSON.stringify(overrides))
  } catch {
    // ignore
  }
}

/** Reads left panel width overrides per phase from localStorage. */
export function getLeftPanelOverrides(): PanelOverridesMap {
  return readOverrides(LEFT_PANEL_OVERRIDES_STORAGE_KEY)
}

/** Reads right panel width overrides per phase from localStorage. */
export function getRightPanelOverrides(): PanelOverridesMap {
  return readOverrides(RIGHT_PANEL_OVERRIDES_STORAGE_KEY)
}

/** Writes one left panel override for the given phase and persists to localStorage. */
export function setLeftPanelOverride(phase: LayoutPhase, width: number) {
  const overrides = readOverrides(LEFT_PANEL_OVERRIDES_STORAGE_KEY)
  overrides[phase] = width
  writeOverrides(LEFT_PANEL_OVERRIDES_STORAGE_KEY, overrides)
}

/** Writes one right panel override for the given phase and persists to localStorage. */
export function setRightPanelOverride(phase: LayoutPhase, width: number) {
  const overrides = readOverrides(RIGHT_PANEL_OVERRIDES_STORAGE_KEY)
  overrides[phase] = width
  writeOverrides(RIGHT_PANEL_OVERRIDES_STORAGE_KEY, overrides)
}
