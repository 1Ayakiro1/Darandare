import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useTranslation } from './useTranslation'

vi.mock('@/stores/i18nStore', () => ({
  useI18nStore: (selector: (s: any) => any) => {
    const state = {
      language: 'en' as const,
      ruTranslations: null,
      setRuTranslations: () => {},
    }
    return selector(state)
  },
}))

describe('useTranslation', () => {
  it('returns t function and language', () => {
    const { result } = renderHook(() => useTranslation())
    expect(typeof result.current.t).toBe('function')
    expect(result.current.language).toBe('en')
  })

  it('t returns string for existing key', () => {
    const { result } = renderHook(() => useTranslation())
    const value = result.current.t('common.back')
    expect(typeof value).toBe('string')
    expect(value.length).toBeGreaterThan(0)
  })

  it('t returns key when key not found in translations', () => {
    const { result } = renderHook(() => useTranslation())
    const value = result.current.t('some.missing.key.xyz')
    expect(value).toBe('some.missing.key.xyz')
  })
})
