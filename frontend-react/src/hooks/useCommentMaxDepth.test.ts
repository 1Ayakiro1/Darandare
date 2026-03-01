import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useCommentMaxDepth } from './useCommentMaxDepth'

function createMatchMediaMock(getWidth: () => number) {
  return vi.fn((query: string) => {
    const m = query.match(/min-width:\s*(\d+)px/)
    const minW = m ? Number(m[1]) : 0
    const matches = getWidth() >= minW
    return {
      matches,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }
  })
}

describe('useCommentMaxDepth', () => {
  let simulatedWidth: number
  let matchMediaMock: ReturnType<typeof createMatchMediaMock>

  beforeEach(() => {
    simulatedWidth = 500
    matchMediaMock = createMatchMediaMock(() => simulatedWidth)
    Object.defineProperty(window, 'matchMedia', {
      value: matchMediaMock,
      writable: true,
      configurable: true,
    })
  })

  it('returns 2 when viewport < 640px', async () => {
    simulatedWidth = 639
    const { result } = renderHook(() => useCommentMaxDepth())
    await waitFor(() => {
      expect(result.current).toBe(2)
    })
  })

  it('returns 3 when viewport >= 640px and < 768px', async () => {
    simulatedWidth = 640
    const { result } = renderHook(() => useCommentMaxDepth())
    await waitFor(() => {
      expect(result.current).toBe(3)
    })
  })

  it('returns 4 when viewport >= 768px and < 1024px', async () => {
    simulatedWidth = 768
    const { result } = renderHook(() => useCommentMaxDepth())
    await waitFor(() => {
      expect(result.current).toBe(4)
    })
  })

  it('returns 5 when viewport >= 1024px', async () => {
    simulatedWidth = 1024
    const { result } = renderHook(() => useCommentMaxDepth())
    await waitFor(() => {
      expect(result.current).toBe(5)
    })
  })
})
