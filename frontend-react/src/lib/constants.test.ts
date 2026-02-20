import { describe, it, expect } from 'vitest'
import { MOBILE_BREAKPOINT, TABLET_BREAKPOINT } from './constants'

describe('constants', () => {
  it('MOBILE_BREAKPOINT is a media query string', () => {
    expect(typeof MOBILE_BREAKPOINT).toBe('string')
    expect(MOBILE_BREAKPOINT).toBe('(max-width: 767px)')
  })

  it('TABLET_BREAKPOINT is a media query string', () => {
    expect(typeof TABLET_BREAKPOINT).toBe('string')
    expect(TABLET_BREAKPOINT).toBe('(max-width: 1023px)')
  })
})
