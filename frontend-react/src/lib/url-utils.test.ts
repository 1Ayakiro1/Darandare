import { describe, it, expect } from 'vitest'
import { isSafeHrefUrl, getSafeHrefUrl, isSafeRelativePath, getSafeRelativePath } from './url-utils'

describe('url-utils', () => {
  describe('isSafeHrefUrl', () => {
    it('allows http and https URLs', () => {
      expect(isSafeHrefUrl('https://example.com')).toBe(true)
      expect(isSafeHrefUrl('http://example.com')).toBe(true)
      expect(isSafeHrefUrl('https://sub.example.com/path?q=1')).toBe(true)
    })
    it('rejects protocol-relative', () => {
      expect(isSafeHrefUrl('//evil.com')).toBe(false)
    })
    it('rejects javascript: and data:', () => {
      expect(isSafeHrefUrl('javascript:alert(1)')).toBe(false)
      expect(isSafeHrefUrl('data:text/html,<script>')).toBe(false)
      expect(isSafeHrefUrl('vbscript:')).toBe(false)
    })
    it('rejects empty or non-string', () => {
      expect(isSafeHrefUrl('')).toBe(false)
      expect(isSafeHrefUrl('   ')).toBe(false)
      expect(isSafeHrefUrl(null as any)).toBe(false)
    })
  })

  describe('getSafeHrefUrl', () => {
    it('returns trimmed http(s) URL when valid', () => {
      expect(getSafeHrefUrl('https://example.com')).toBe('https://example.com')
      expect(getSafeHrefUrl('  http://example.com  ')).toBe('http://example.com')
    })
    it('prepends https when no protocol', () => {
      expect(getSafeHrefUrl('example.com')).toBe('https://example.com')
      expect(getSafeHrefUrl('www.example.com')).toBe('https://www.example.com')
    })
    it('returns null for dangerous input', () => {
      expect(getSafeHrefUrl('javascript:alert(1)')).toBe(null)
      expect(getSafeHrefUrl('//evil.com')).toBe(null)
      expect(getSafeHrefUrl('')).toBe(null)
    })
  })

  describe('isSafeRelativePath', () => {
    it('allows single-slash relative paths', () => {
      expect(isSafeRelativePath('/community/articles/123')).toBe(true)
      expect(isSafeRelativePath('/')).toBe(true)
    })
    it('rejects protocol-relative', () => {
      expect(isSafeRelativePath('//evil.com')).toBe(false)
    })
    it('rejects empty or no leading slash', () => {
      expect(isSafeRelativePath('')).toBe(false)
      expect(isSafeRelativePath('community/foo')).toBe(false)
    })
  })

  describe('getSafeRelativePath', () => {
    it('returns trimmed path when safe', () => {
      expect(getSafeRelativePath('/community/articles/1')).toBe('/community/articles/1')
    })
    it('returns null when unsafe', () => {
      expect(getSafeRelativePath('//evil.com')).toBe(null)
    })
  })
})
