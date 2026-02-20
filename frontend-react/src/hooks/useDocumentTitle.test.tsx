import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useDocumentTitle } from './useDocumentTitle'

describe('useDocumentTitle', () => {
  const originalTitle = document.title

  beforeEach(() => {
    document.title = originalTitle
  })

  afterEach(() => {
    document.title = originalTitle
  })

  it('sets document.title to "Aetheris" when title is empty string', () => {
    renderHook(() => useDocumentTitle(''))
    expect(document.title).toBe('Aetheris')
  })

  it('sets document.title to "Page | Aetheris" when title is provided', () => {
    renderHook(() => useDocumentTitle('Page'))
    expect(document.title).toBe('Page | Aetheris')
  })

  it('trims whitespace from title', () => {
    renderHook(() => useDocumentTitle('  Profile  '))
    expect(document.title).toBe('Profile | Aetheris')
  })

  it('restores previous title on unmount', () => {
    document.title = 'Previous'
    const { unmount } = renderHook(() => useDocumentTitle('Temp'))
    expect(document.title).toBe('Temp | Aetheris')
    unmount()
    expect(document.title).toBe('Previous')
  })

  it('uses DEFAULT_TITLE when title is undefined', () => {
    renderHook(() => useDocumentTitle(undefined))
    expect(document.title).toBe('Aetheris')
  })
})
