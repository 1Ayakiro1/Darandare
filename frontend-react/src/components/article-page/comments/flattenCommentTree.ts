import type { CommentNode } from './types'

export type FlattenedComment = {
  node: CommentNode
  depth: number
  replyCount: number
  isCollapsed: boolean
}

/**
 * Builds a flat list from the comment tree for render.
 * Does not recurse into nodes whose id is in collapsedIds.
 */
export function flattenCommentTree(
  roots: CommentNode[],
  collapsedIds: Set<string>
): FlattenedComment[] {
  const out: FlattenedComment[] = []

  function walk(nodes: CommentNode[], depth: number): void {
    for (const node of nodes) {
      const isCollapsed = collapsedIds.has(node.id)
      out.push({
        node,
        depth,
        replyCount: node.replies.length,
        isCollapsed,
      })
      if (!isCollapsed) {
        walk(node.replies, depth + 1)
      }
    }
  }

  walk(roots, 0)
  return out
}
