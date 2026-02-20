import { describe, it, expect } from 'vitest'
import { normalizeR2Url, isR2Url } from './r2-url-helper'

describe('normalizeR2Url', () => {
  it('returns null for null', () => {
    expect(normalizeR2Url(null)).toBe(null)
  })

  it('returns null for undefined', () => {
    expect(normalizeR2Url(undefined)).toBe(null)
  })

  it('returns null for empty string', () => {
    expect(normalizeR2Url('')).toBe(null)
  })

  it('returns url unchanged when not R2 and no public URL configured', () => {
    const url = 'https://example.com/image.png'
    expect(normalizeR2Url(url)).toBe(url)
  })

  it('returns R2 URL unchanged when env vars not set (no transform)', () => {
    const url = 'https://acc.r2.cloudflarestorage.com/bucket/path'
    expect(normalizeR2Url(url)).toBe(url)
  })
})

describe('isR2Url', () => {
  it('returns false for null', () => {
    expect(isR2Url(null)).toBe(false)
  })

  it('returns false for undefined', () => {
    expect(isR2Url(undefined)).toBe(false)
  })

  it('returns false for empty string', () => {
    expect(isR2Url('')).toBe(false)
  })

  it('returns true for URL containing .r2.cloudflarestorage.com', () => {
    expect(isR2Url('https://x.r2.cloudflarestorage.com/bucket/path')).toBe(true)
  })

  it('returns false for non-R2 URL when public URL not set', () => {
    expect(isR2Url('https://example.com/foo')).toBe(false)
  })
})
