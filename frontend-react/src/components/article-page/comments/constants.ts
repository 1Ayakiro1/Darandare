/**
 * Comment nesting: indent and max depth per viewport breakpoint.
 * Used by the nesting-depth hook to cap visual depth and apply marginLeft.
 */

/** Depth up to which replies are visible by default (0 and 1). Deeper replies are behind "N more replies". */
export const DEFAULT_VISIBLE_DEPTH = 1;

/** Horizontal indent per nesting level (px). */
export const COMMENT_INDENT_PX = 40;

/** Min-width breakpoints (px) for responsive max depth. */
export const COMMENT_BREAKPOINTS_PX = {
  sm: 640,
  md: 768,
  lg: 1024,
} as const;

/** Max nesting depth by breakpoint (default = no breakpoint). */
export const MAX_DEPTH_BY_BREAKPOINT: Record<'default' | keyof typeof COMMENT_BREAKPOINTS_PX, number> = {
  default: 2,
  sm: 3,
  md: 4,
  lg: 5,
};
