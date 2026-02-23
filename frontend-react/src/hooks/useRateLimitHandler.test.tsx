import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useRateLimitHandler } from './useRateLimitHandler'
import { RateLimitError } from '@/lib/errors'

const { mockToastWarning } = vi.hoisted(() => ({
  mockToastWarning: vi.fn(),
}))
vi.mock('sonner', () => ({
  toast: {
    warning: mockToastWarning,
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}))
vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

describe('useRateLimitHandler', () => {
  beforeEach(() => {
    mockToastWarning.mockClear()
  })

  it('returns true and shows toast when error is RateLimitError with waitTime > 0', () => {
    const { result } = renderHook(() => useRateLimitHandler())
    const handler = result.current
    const error = new RateLimitError(5, 'mutation')
    expect(handler(error)).toBe(true)
    expect(mockToastWarning).toHaveBeenCalledTimes(1)
    expect(mockToastWarning).toHaveBeenCalledWith(
      'common.rateLimitExceeded',
      expect.objectContaining({
        description: expect.any(String),
        id: 'rate-limit',
      })
    )
    expect(mockToastWarning.mock.calls[0][1].description.length).toBeGreaterThan(0)
  })

  it('returns true and shows toast when error is RateLimitError with waitTime 0', () => {
    const { result } = renderHook(() => useRateLimitHandler())
    const handler = result.current
    const error = new RateLimitError(0, 'query')
    expect(handler(error)).toBe(true)
    expect(mockToastWarning).toHaveBeenCalledTimes(1)
    expect(mockToastWarning).toHaveBeenCalledWith(
      'common.rateLimitExceeded',
      expect.objectContaining({
        description: expect.any(String),
        id: 'rate-limit',
      })
    )
  })

  it('returns false and does not show toast for non-RateLimitError', () => {
    const { result } = renderHook(() => useRateLimitHandler())
    const handler = result.current
    expect(handler(new Error('other'))).toBe(false)
    expect(mockToastWarning).not.toHaveBeenCalled()
  })
})
