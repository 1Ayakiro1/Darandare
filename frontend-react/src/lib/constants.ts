/**
 * Shared app constants
 */

/** Tailwind class for community layout main content (container + padding). Use on main/region inside AppShell. */
export const COMMUNITY_PAGE_CONTENT_CLASS = 'container py-4 sm:py-6 px-4 sm:px-6'

/** Media query for small screens / compact content (max-width 767px). Use for dense UI (filters, modals), not for shell layout. */
export const MOBILE_BREAKPOINT = '(max-width: 767px)'

/** Media query for create/edit article layout (nav fixed, Save draft in header below 640px) */
export const EDITOR_MOBILE_BREAKPOINT = '(max-width: 639px)'

/** Media query for mobile shell: drawer, sidebar hidden (max-width 1023px). Use for shell-related behavior (e.g. pull-to-refresh when sidebar is hidden). */
export const TABLET_BREAKPOINT = '(max-width: 1023px)'

/** Media query for right panel as column + resize (min-width 1024px, same as left sidebar). Below this, right panel is Sheet on mobile only; no overlay. */
export const RIGHT_PANEL_DESKTOP_BREAKPOINT = '(min-width: 1024px)'

/** Media query for auto-opening right panel when content is set (viewport up to 1024px inclusive). */
export const RIGHT_PANEL_AUTO_OPEN_MAX_WIDTH = '(max-width: 1024px)'
