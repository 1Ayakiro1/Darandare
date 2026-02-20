import { describe, it, expect } from 'vitest'
import { sanitizeHtml } from './sanitize'

describe('sanitizeHtml', () => {
  it('returns empty string for non-string input', () => {
    expect(sanitizeHtml(null as any)).toBe('')
    expect(sanitizeHtml(undefined as any)).toBe('')
    expect(sanitizeHtml(42 as any)).toBe('')
  })

  it('returns empty string for empty string', () => {
    expect(sanitizeHtml('')).toBe('')
  })

  it('allows safe HTML tags', () => {
    const html = '<p>Hello <strong>world</strong></p>'
    expect(sanitizeHtml(html)).toContain('Hello')
    expect(sanitizeHtml(html)).toContain('world')
    expect(sanitizeHtml(html)).toContain('<p>')
    expect(sanitizeHtml(html)).toContain('<strong>')
  })

  it('strips script tags', () => {
    const html = '<p>Ok</p><script>alert(1)</script>'
    const out = sanitizeHtml(html)
    expect(out).not.toContain('script')
    expect(out).not.toContain('alert')
  })

  it('strips dangerous attributes like onerror', () => {
    const html = '<img src="x" onerror="alert(1)">'
    const out = sanitizeHtml(html)
    expect(out).not.toContain('onerror')
  })

  it('allows safe attributes like href and src', () => {
    const html = '<a href="https://example.com">link</a>'
    expect(sanitizeHtml(html)).toContain('href')
    expect(sanitizeHtml(html)).toContain('https://example.com')
  })
})
