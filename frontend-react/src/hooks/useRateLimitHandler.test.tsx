import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useRateLimitHandler } from './useRateLimitHandler'
import { RateLimitError } from '@/lib/errors'

const mockToast = vi.fn()
vi.mock('@/components/ui/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}))
vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('useRateLimitHandler', () => {
  beforeEach(() => {
    mockToast.mockClear()
  })

  it('returns true and shows toast when error is RateLimitError with waitTime > 0', () => {
    const { result } = renderHook(() => useRateLimitHandler())
    const handler = result.current
    const error = new RateLimitError(5, 'mutation')
    expect(handler(error)).toBe(true)
    expect(mockToast).toHaveBeenCalledTimes(1)
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'common.rateLimitExceeded',
        variant: 'destructive',
        dedupeKey: 'rate-limit',
      })
    )
    // With our mock t(key) => key, description is the translation key (or interpolated message in real app)
    expect(typeof mockToast.mock.calls[0][0].description).toBe('string')
    expect(mockToast.mock.calls[0][0].description.length).toBeGreaterThan(0)
  })

  it('returns true and shows toast when error is RateLimitError with waitTime 0', () => {
    const { result } = renderHook(() => useRateLimitHandler())
    const handler = result.current
    const error = new RateLimitError(0, 'query')
    expect(handler(error)).toBe(true)
    expect(mockToast).toHaveBeenCalledTimes(1)
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'common.rateLimitExceeded',
        variant: 'destructive',
        dedupeKey: 'rate-limit',
      })
    )
  })

  it('returns false and does not show toast for non-RateLimitError', () => {
    const { result } = renderHook(() => useRateLimitHandler())
    const handler = result.current
    expect(handler(new Error('other'))).toBe(false)
    expect(mockToast).not.toHaveBeenCalled()
  })
})
