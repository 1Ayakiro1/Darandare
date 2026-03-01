import { useMediaQuery } from '@/hooks/useMediaQuery'
import {
  COMMENT_BREAKPOINTS_PX,
  MAX_DEPTH_BY_BREAKPOINT,
} from '@/components/article-page/comments/constants'

/**
 * Returns max comment nesting depth (2–5) based on viewport.
 * Mobile-first: lg (1024px) → 5, md (768px) → 4, sm (640px) → 3, default → 2.
 * Breakpoints match Tailwind and COMMENT_BREAKPOINTS_PX.
 */
export function useCommentMaxDepth(): number {
  const isLg = useMediaQuery(`(min-width: ${COMMENT_BREAKPOINTS_PX.lg}px)`)
  const isMd = useMediaQuery(`(min-width: ${COMMENT_BREAKPOINTS_PX.md}px)`)
  const isSm = useMediaQuery(`(min-width: ${COMMENT_BREAKPOINTS_PX.sm}px)`)

  if (isLg) return MAX_DEPTH_BY_BREAKPOINT.lg
  if (isMd) return MAX_DEPTH_BY_BREAKPOINT.md
  if (isSm) return MAX_DEPTH_BY_BREAKPOINT.sm
  return MAX_DEPTH_BY_BREAKPOINT.default
}
