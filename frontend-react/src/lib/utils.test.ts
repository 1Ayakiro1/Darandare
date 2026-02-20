import { describe, it, expect } from 'vitest'
import { cn, stripHtml } from './utils'

describe('cn', () => {
  it('merges class names', () => {
    expect(cn('a', 'b')).toBe('a b')
  })

  it('handles undefined and null', () => {
    expect(cn('a', undefined, 'b', null)).toBe('a b')
  })

  it('handles conditional classes (tailwind-merge)', () => {
    expect(cn('p-4', 'p-2')).toBe('p-2')
  })

  it('returns empty string for no inputs', () => {
    expect(cn()).toBe('')
  })
})

describe('stripHtml', () => {
  it('returns empty string for empty string', () => {
    expect(stripHtml('')).toBe('')
  })

  it('returns empty string for non-string', () => {
    expect(stripHtml(null as any)).toBe('')
    expect(stripHtml(undefined as any)).toBe('')
  })

  it('strips script tags and content', () => {
    expect(stripHtml('<script>alert(1)</script>hello')).toContain('hello')
    expect(stripHtml('<script>alert(1)</script>hello')).not.toContain('script')
    expect(stripHtml('<script>alert(1)</script>hello')).not.toContain('alert')
  })

  it('strips style tags and content', () => {
    expect(stripHtml('<style>.x{}</style>text')).toContain('text')
    expect(stripHtml('<style>.x{}</style>text')).not.toContain('style')
  })

  it('strips HTML tags', () => {
    expect(stripHtml('<p>hello</p>')).toBe('hello')
    expect(stripHtml('<div><span>a</span></div>')).toBe('a')
  })

  it('normalizes whitespace', () => {
    expect(stripHtml('  a   b  \n  c  ')).toBe('a b c')
  })
})
