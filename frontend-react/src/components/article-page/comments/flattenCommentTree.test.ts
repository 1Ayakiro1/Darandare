import { describe, it, expect } from 'vitest'
import { flattenCommentTree } from './flattenCommentTree'
import type { CommentNode } from './types'

function makeNode(
  id: string,
  overrides: Partial<CommentNode> = {}
): CommentNode {
  return {
    id,
    text: '',
    createdAt: '',
    author: { id: id, username: 'u' },
    replies: [],
    ...overrides,
  }
}

describe('flattenCommentTree', () => {
  it('one root, no replies → one item with depth 0, replyCount 0', () => {
    const roots: CommentNode[] = [makeNode('root')]
    const result = flattenCommentTree(roots, new Set())
    expect(result).toHaveLength(1)
    expect(result[0].node.id).toBe('root')
    expect(result[0].depth).toBe(0)
    expect(result[0].replyCount).toBe(0)
    expect(result[0].isCollapsed).toBe(false)
  })

  it('root + one reply → two items, depths 0 and 1; replyCount on root 1', () => {
    const reply = makeNode('reply')
    const root = makeNode('root', { replies: [reply] })
    const result = flattenCommentTree([root], new Set())
    expect(result).toHaveLength(2)
    expect(result[0].node.id).toBe('root')
    expect(result[0].depth).toBe(0)
    expect(result[0].replyCount).toBe(1)
    expect(result[1].node.id).toBe('reply')
    expect(result[1].depth).toBe(1)
    expect(result[1].replyCount).toBe(0)
  })

  it('when root id is in collapsedIds → only root in result (reply not included)', () => {
    const reply = makeNode('reply')
    const root = makeNode('root', { replies: [reply] })
    const result = flattenCommentTree([root], new Set(['root']))
    expect(result).toHaveLength(1)
    expect(result[0].node.id).toBe('root')
    expect(result[0].isCollapsed).toBe(true)
  })

  it('replyCount = node.replies.length and isCollapsed = collapsedIds.has(node.id) for each item', () => {
    const grandchild = makeNode('grandchild')
    const child = makeNode('child', { replies: [grandchild] })
    const root = makeNode('root', { replies: [child] })
    const collapsedIds = new Set<string>(['child'])
    const result = flattenCommentTree([root], collapsedIds)
    expect(result).toHaveLength(2)
    expect(result[0].replyCount).toBe(root.replies.length)
    expect(result[0].replyCount).toBe(1)
    expect(result[0].isCollapsed).toBe(collapsedIds.has(root.id))
    expect(result[1].replyCount).toBe(child.replies.length)
    expect(result[1].replyCount).toBe(1)
    expect(result[1].isCollapsed).toBe(collapsedIds.has(child.id))
    // grandchild not in result because child is collapsed
    expect(result.map((r) => r.node.id)).toEqual(['root', 'child'])
  })
})
