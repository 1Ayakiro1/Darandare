import { describe, it, expect } from 'vitest'
import { normalizeR2Url, isR2Url, stripBlobUrlForApi, getR2ImageSrc, isValidMediaUrl, getR2ProxyPathForValidation } from './r2-url-helper'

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

  it('returns null for blob URL (origin-bound, cannot use from other origin)', () => {
    expect(normalizeR2Url('blob:https://aetheris-web.example/abc')).toBe(null)
  })

  it('returns url unchanged when not R2 and no public URL configured', () => {
    const url = 'https://example.com/image.png'
    expect(normalizeR2Url(url)).toBe(url)
  })

  it('returns R2 URL unchanged when env vars not set (no transform)', () => {
    const url = 'https://acc.r2.cloudflarestorage.com/bucket/path'
    expect(normalizeR2Url(url)).toBe(url)
  })

  it('returns null for bare filename (no path prefix) to avoid wrong R2 key', () => {
    expect(normalizeR2Url('1771939090099-mzrvpg.png')).toBe(null)
    expect(normalizeR2Url('file.gif')).toBe(null)
  })

  it('keeps full URL with channels/ path as-is (legacy R2 keys)', () => {
    const url = 'https://pub-xxx.r2.dev/channels/89bfbd15-56c9-4f1f-907e-e09fc462ad66/1771939090099-mzrvpg.png'
    expect(normalizeR2Url(url)).toBe(url)
  })
})

describe('isValidMediaUrl', () => {
  it('returns true for empty/null/undefined', () => {
    expect(isValidMediaUrl('')).toBe(true)
    expect(isValidMediaUrl(null)).toBe(true)
    expect(isValidMediaUrl(undefined)).toBe(true)
  })
  it('returns true for full http(s) URL', () => {
    expect(isValidMediaUrl('https://pub-xxx.r2.dev/blogs/id/file.png')).toBe(true)
    expect(isValidMediaUrl('http://example.com/img.png')).toBe(true)
  })
  it('returns true for path with allowed prefix', () => {
    expect(isValidMediaUrl('blogs/abc/file.png')).toBe(true)
    expect(isValidMediaUrl('channels/uuid/file.gif')).toBe(true)
    expect(isValidMediaUrl('avatars/user/file.jpg')).toBe(true)
  })
  it('returns false for path with ..', () => {
    expect(isValidMediaUrl('blogs/../other/file.png')).toBe(false)
  })
  it('returns false for bare filename', () => {
    expect(isValidMediaUrl('file.png')).toBe(false)
  })
})

describe('getR2ProxyPathForValidation', () => {
  it('returns path when valid prefix', () => {
    expect(getR2ProxyPathForValidation('/api/r2-proxy/channels/id/file.png')).toBe('channels/id/file.png')
    expect(getR2ProxyPathForValidation('/api/r2-proxy/blogs/id/file.png')).toBe('blogs/id/file.png')
  })
  it('returns null when path contains ..', () => {
    expect(getR2ProxyPathForValidation('/api/r2-proxy/blogs/../secret')).toBe(null)
  })
  it('returns null when path has no allowed prefix', () => {
    expect(getR2ProxyPathForValidation('/api/r2-proxy/other/file.png')).toBe(null)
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

describe('stripBlobUrlForApi', () => {
  it('returns null for blob URL', () => {
    expect(stripBlobUrlForApi('blob:https://example.com/uuid')).toBe(null)
  })
  it('returns url for https', () => {
    expect(stripBlobUrlForApi('https://cdn.example/img.png')).toBe('https://cdn.example/img.png')
  })
  it('returns null/undefined for null/undefined', () => {
    expect(stripBlobUrlForApi(null)).toBe(null)
    expect(stripBlobUrlForApi(undefined)).toBe(undefined)
  })
})

describe('getR2ImageSrc', () => {
  it('returns null for null/undefined', () => {
    expect(getR2ImageSrc(null)).toBe(null)
    expect(getR2ImageSrc(undefined)).toBe(null)
  })
  it('returns same as normalizeR2Url when url is not R2 or env has no VITE_R2_PUBLIC_URL', () => {
    expect(getR2ImageSrc('https://example.com/img.png')).toBe('https://example.com/img.png')
    expect(getR2ImageSrc('')).toBe(null)
  })
})
