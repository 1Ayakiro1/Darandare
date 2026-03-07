import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useHideBarOnScrollDown } from './useHideBarOnScrollDown'

describe('useHideBarOnScrollDown', () => {
  let scrollTop = 0
  let scrollListeners: (() => void)[] = []
  let rafCallbacks: (() => void)[] = []
  let reducedMotionMatches = false

  beforeEach(() => {
    scrollTop = 0
    scrollListeners = []
    rafCallbacks = []
    reducedMotionMatches = false

    Object.defineProperty(window, 'matchMedia', {
      value: vi.fn((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)' ? reducedMotionMatches : false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
      writable: true,
      configurable: true,
    })

    vi.stubGlobal(
      'requestAnimationFrame',
      (cb: () => void) => {
        rafCallbacks.push(cb)
        return rafCallbacks.length
      }
    )
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
  })

  function flushScroll() {
    scrollListeners.forEach((fn) => fn())
    rafCallbacks.forEach((cb) => cb())
    rafCallbacks.length = 0
  }

  it('returns true when enabled is false (desktop)', () => {
    const { result } = renderHook(() =>
      useHideBarOnScrollDown({ enabled: false, respectReducedMotion: false })
    )
    expect(result.current).toBe(true)
  })

  it('returns true when no scroll container exists', () => {
    vi.spyOn(document, 'getElementById').mockReturnValue(null)
    const { result } = renderHook(() =>
      useHideBarOnScrollDown({ enabled: true, scrollContainerId: 'missing', respectReducedMotion: false })
    )
    expect(result.current).toBe(true)
  })

  it('hides bar when scrolling down and shows when scrolling up', () => {
    const container = document.createElement('div')
    Object.defineProperty(container, 'scrollTop', {
      get: () => scrollTop,
      configurable: true,
    })
    Object.defineProperty(container, 'scrollHeight', { value: 1000, configurable: true })
    Object.defineProperty(container, 'clientHeight', { value: 400, configurable: true })
    container.addEventListener = ((_type: string, fn: () => void) => {
      scrollListeners.push(fn)
    }) as typeof container.addEventListener
    container.removeEventListener = vi.fn() as typeof container.removeEventListener

    vi.spyOn(document, 'getElementById').mockImplementation((id: string) =>
      id === 'app-shell-scroll' ? (container as HTMLElement) : null
    )

    const { result } = renderHook(() =>
      useHideBarOnScrollDown({ enabled: true, respectReducedMotion: false })
    )

    expect(result.current).toBe(true)

    act(() => {
      scrollTop = 50
      flushScroll()
    })
    expect(result.current).toBe(false)

    act(() => {
      scrollTop = 30
      flushScroll()
    })
    expect(result.current).toBe(true)
  })

  it('shows bar when scroll position is near bottom (so user does not need to scroll to absolute end)', () => {
    const container = document.createElement('div')
    Object.defineProperty(container, 'scrollTop', { get: () => scrollTop, configurable: true })
    Object.defineProperty(container, 'scrollHeight', { value: 1000, configurable: true })
    Object.defineProperty(container, 'clientHeight', { value: 400, configurable: true })
    container.addEventListener = ((_type: string, fn: () => void) => {
      scrollListeners.push(fn)
    }) as typeof container.addEventListener
    container.removeEventListener = vi.fn() as typeof container.removeEventListener
    vi.spyOn(document, 'getElementById').mockImplementation((id: string) =>
      id === 'app-shell-scroll' ? (container as HTMLElement) : null
    )

    const { result } = renderHook(() =>
      useHideBarOnScrollDown({ enabled: true, respectReducedMotion: false })
    )

    act(() => {
      scrollTop = 300
      flushScroll()
    })
    expect(result.current).toBe(false)

    act(() => {
      scrollTop = 470
      flushScroll()
    })
    expect(result.current).toBe(true)
  })

  it('returns true when prefers-reduced-motion and enabled', () => {
    reducedMotionMatches = true
    const { result } = renderHook(() =>
      useHideBarOnScrollDown({ enabled: true, respectReducedMotion: true })
    )
    expect(result.current).toBe(true)
  })
})
