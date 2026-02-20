import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useDraftSync } from './useDraftSync'
import type { UseDraftSyncParams } from './useDraftSync'

vi.mock('@/stores/authStore', () => ({
  useAuthStore: () => ({ user: { id: 'user-1' } }),
}))
vi.mock('@/components/ui/use-toast', () => ({
  useToast: () => ({ toast: vi.fn() }),
}))
vi.mock('@/hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))
vi.mock('@/api/drafts', () => ({
  createDraft: vi.fn().mockResolvedValue({ id: 'draft-1' }),
  updateDraft: vi.fn().mockResolvedValue(undefined),
  getDraft: vi.fn().mockResolvedValue(null),
  getDrafts: vi.fn().mockResolvedValue([]),
}))

const defaultParams: UseDraftSyncParams = {
  draftId: null,
  setDraftId: vi.fn(),
  title: '',
  blocks: [],
  excerpt: '',
  tags: [],
  difficulty: 'beginner',
  resolvePreviewUrl: () => null,
  searchParams: new URLSearchParams(),
  setSearchParams: vi.fn(),
}

describe('useDraftSync', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns isUnmountingRef as a ref object with current false initially', () => {
    const { result } = renderHook(() => useDraftSync(defaultParams))
    expect(result.current.isUnmountingRef).toBeDefined()
    expect(result.current.isUnmountingRef).toHaveProperty('current', false)
  })

  it('returns all expected refs and methods for CreateArticlePage unmount/publish flow', () => {
    const { result } = renderHook(() => useDraftSync(defaultParams))
    expect(result.current.loadedDraftIdRef).toBeDefined()
    expect(result.current.loadedDraftIdRef.current).toBeNull()
    expect(result.current.publishedSuccessfullyRef).toBeDefined()
    expect(result.current.publishedSuccessfullyRef.current).toBe(false)
    expect(result.current.skipSaveDraftOnUnmountRef).toBeDefined()
    expect(result.current.skipSaveDraftOnUnmountRef.current).toBe(false)
    expect(result.current.markPublished).toBeDefined()
    expect(result.current.markSkipSaveOnUnmount).toBeDefined()
    expect(result.current.saveDraft).toBeDefined()
    expect(result.current.loadDraft).toBeDefined()
    expect(typeof result.current.saveDraft).toBe('function')
    expect(typeof result.current.loadDraft).toBe('function')
  })
})
