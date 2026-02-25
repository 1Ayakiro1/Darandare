/**
 * Right panel (Telegram-style) width and resize constants.
 * Used by AppShellRightPanel for column/overlay layout and resize handle.
 */

export const RIGHT_PANEL_MIN = 240
export const RIGHT_PANEL_MAX = 480
export const RIGHT_PANEL_DEFAULT = 320
export const RIGHT_PANEL_RESIZE_HANDLE_WIDTH = 4

/** Minimum width (px) reserved for main content area; panel width is capped by (viewport - this). */
export const RIGHT_PANEL_MIN_MAIN_CONTENT_WIDTH = 640

/** Viewport (px) above which full default width (RIGHT_PANEL_DEFAULT) is used. Below this, width is reduced in 1024–1200 range. */
export const RIGHT_PANEL_FULL_DEFAULT_VIEWPORT = 1200
/** Viewport (px) from which the narrow default applies; below this the panel is Sheet. */
export const RIGHT_PANEL_REDUCE_MIN_VIEWPORT = 1024
/** Default panel width at 1024px viewport (narrow end of 1024–1200 range). */
export const RIGHT_PANEL_DEFAULT_AT_1024 = 280

export const RIGHT_PANEL_WIDTH_STORAGE_KEY = 'app-shell-right-panel-width'

/**
 * Default panel width for the current viewport.
 * - Viewport > 1200 px: default width is 320 px (RIGHT_PANEL_DEFAULT).
 * - Viewport 1024–1200 px: automatic reduction, linear interpolation 280–320.
 * - Viewport < 1024 px: 320 (column not used; panel is Sheet).
 */
export function getDefaultWidthForViewport(viewportWidth: number): number {
  if (viewportWidth > RIGHT_PANEL_FULL_DEFAULT_VIEWPORT) return RIGHT_PANEL_DEFAULT
  if (viewportWidth >= RIGHT_PANEL_REDUCE_MIN_VIEWPORT && viewportWidth <= RIGHT_PANEL_FULL_DEFAULT_VIEWPORT) {
    const t = (viewportWidth - RIGHT_PANEL_REDUCE_MIN_VIEWPORT) / (RIGHT_PANEL_FULL_DEFAULT_VIEWPORT - RIGHT_PANEL_REDUCE_MIN_VIEWPORT)
    const w = Math.round(RIGHT_PANEL_DEFAULT_AT_1024 + (RIGHT_PANEL_DEFAULT - RIGHT_PANEL_DEFAULT_AT_1024) * t)
    return Math.min(RIGHT_PANEL_MAX, Math.max(RIGHT_PANEL_MIN, w))
  }
  return RIGHT_PANEL_DEFAULT
}
