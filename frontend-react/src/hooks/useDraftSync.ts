/**
 * Hook for create-article draft: auto-save, load by id, manual save.
 * Owns isSavingDraft, isLoadingDraft, lastDraftSaveTime and refs for unmount/publish/skip-save.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Block } from '@blocknote/core'
import { useQueryClient } from '@tanstack/react-query'
import { createDraft, updateDraft, getDraft, getDrafts } from '@/api/drafts'
import type { Article } from '@/types/article'
import { useAuthStore } from '@/stores/authStore'
import { useToast } from '@/components/ui/use-toast'
import { useTranslation } from '@/hooks/useTranslation'
import { logger } from '@/lib/logger'
import { slateToBlockNote } from '@/lib/slate-to-blocknote'
import { DRAFT_SAVE_COOLDOWN } from '@/pages/create-edit/constants'

export interface DraftFormData {
  title: string
  blocks: Block[]
  excerpt: string
  tags: string[]
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  previewImage: string | null
}

export interface UseDraftSyncParams {
  draftId: string | null
  setDraftId: (id: string | null) => void
  title: string
  blocks: Block[]
  excerpt: string
  tags: string[]
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  resolvePreviewUrl: () => string | null
  searchParams: URLSearchParams
  setSearchParams: (params: URLSearchParams, opts?: { replace?: boolean }) => void
}

export function useDraftSync(params: UseDraftSyncParams) {
  const {
    draftId,
    setDraftId,
    title,
    blocks,
    excerpt,
    tags,
    difficulty,
    resolvePreviewUrl,
    searchParams,
    setSearchParams,
  } = params

  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const { t } = useTranslation()

  const [isSavingDraft, setIsSavingDraft] = useState(false)
  const [isLoadingDraft, setIsLoadingDraft] = useState(false)
  const [lastDraftSaveTime, setLastDraftSaveTime] = useState(0)

  const isUnmountingRef = useRef(false)
  const publishedSuccessfullyRef = useRef(false)
  const skipSaveDraftOnUnmountRef = useRef(false)
  const loadedDraftIdRef = useRef<string | null>(null)

  const mapDifficultyToBackend = useCallback(
    (diff: 'beginner' | 'intermediate' | 'advanced'): 'easy' | 'medium' | 'hard' => {
      const mapping: Record<'beginner' | 'intermediate' | 'advanced', 'easy' | 'medium' | 'hard'> = {
        beginner: 'easy',
        intermediate: 'medium',
        advanced: 'hard',
      }
      return mapping[diff] || 'medium'
    },
    []
  )

  const loadDraft = useCallback(
    async (id: string): Promise<DraftFormData | null> => {
      setIsLoadingDraft(true)
      try {
        const draft = await getDraft(id)
        if (!draft) return null

        let parsedBlocks: Block[] = []
        if (draft.content) {
          try {
            const rawContent = typeof draft.content === 'string' ? JSON.parse(draft.content) : draft.content
            if (rawContent?.format === 'blocknote' && Array.isArray(rawContent.blocks)) {
              parsedBlocks = rawContent.blocks
            } else if (Array.isArray(rawContent)) {
              parsedBlocks = slateToBlockNote(rawContent)
            }
          } catch {
            parsedBlocks = []
          }
        } else if (draft.contentJSON) {
          try {
            const jsonContent = typeof draft.contentJSON === 'string' ? JSON.parse(draft.contentJSON) : draft.contentJSON
            if (Array.isArray(jsonContent)) {
              parsedBlocks = slateToBlockNote(jsonContent)
            } else if (jsonContent?.format === 'blocknote' && Array.isArray(jsonContent.blocks)) {
              parsedBlocks = jsonContent.blocks
            }
          } catch {
            parsedBlocks = []
          }
        }

        const nextDifficulty =
          draft.difficulty && ['beginner', 'intermediate', 'advanced'].includes(draft.difficulty)
            ? (draft.difficulty as DraftFormData['difficulty'])
            : 'intermediate'

        return {
          title: draft.title ?? '',
          blocks: parsedBlocks,
          excerpt: draft.excerpt ?? '',
          tags: draft.tags ?? [],
          difficulty: nextDifficulty,
          previewImage: draft.previewImage ?? null,
        }
      } catch (error) {
        logger.error('[useDraftSync] Failed to load draft:', error)
        toast({
          title: t('createArticle.unableToLoadDraft'),
          description: t('createArticle.unableToLoadDraftDescription'),
          variant: 'destructive',
        })
        return null
      } finally {
        setIsLoadingDraft(false)
      }
    },
    [t, toast]
  )

  const performSave = useCallback(
    async (options: { previewImageUrl?: string | null } = {}): Promise<Article | null> => {
      if (!user) return null
      const previewImage = options.previewImageUrl ?? resolvePreviewUrl()
      const draftTitle = (title || t('createArticle.untitledDraft')).trim()
      const finalDraftTitle = draftTitle.length < 10 ? draftTitle.padEnd(10, ' ') : draftTitle
      const contentPayload = { format: 'blocknote' as const, blocks }
      const draftData: Record<string, unknown> = {
        title: finalDraftTitle,
        content: contentPayload,
        excerpt: (excerpt || ' ').trim(),
        tags,
        difficulty: mapDifficultyToBackend(difficulty),
      }
      if (previewImage) {
        ;(draftData as any).previewImage = previewImage
        ;(draftData as any).preview_image = previewImage
        ;(draftData as any).cover_url = previewImage
      }

      let saved: Article
      if (draftId) {
        try {
          saved = await updateDraft(draftId, draftData as any)
        } catch (error: any) {
          if (error?.message?.includes('Draft not found') || error?.message?.includes('not found')) {
            const existingDrafts = await getDrafts(0, 10)
            const similar = existingDrafts.find(
              (d) => d.title.trim() === finalDraftTitle && String(d.author?.id) === String(user.id)
            )
            if (similar) {
              saved = await updateDraft(similar.id, draftData as any)
              setDraftId(saved.id)
            } else {
              saved = await createDraft(draftData as any)
              setDraftId(saved.id)
            }
          } else {
            throw error
          }
        }
      } else {
        try {
          const existingDrafts = await getDrafts(0, 10)
          const similar = existingDrafts.find(
            (d) =>
              d.title.trim() === finalDraftTitle &&
              String(d.author?.id) === String(user.id) &&
              (d.updatedAt ? new Date(d.updatedAt).getTime() > Date.now() - 60000 : false)
          )
          if (similar) {
            saved = await updateDraft(similar.id, draftData as any)
            setDraftId(saved.id)
          } else {
            saved = await createDraft(draftData as any)
            setDraftId(saved.id)
          }
        } catch {
          saved = await createDraft(draftData as any)
          setDraftId(saved.id)
        }
      }

      setLastDraftSaveTime(Date.now())
      loadedDraftIdRef.current = String(saved.id)
      const nextParams = new URLSearchParams(searchParams)
      nextParams.set('draft', saved.id)
      setSearchParams(nextParams, { replace: true })
      queryClient.invalidateQueries({ queryKey: ['drafts'] })
      return saved
    },
    [
      user,
      title,
      blocks,
      excerpt,
      tags,
      difficulty,
      resolvePreviewUrl,
      draftId,
      mapDifficultyToBackend,
      t,
      searchParams,
      setSearchParams,
      queryClient,
    ]
  )

  const saveDraft = useCallback(
    async (options?: { previewImageUrl?: string | null }): Promise<void> => {
      if (!user) {
        toast({
          title: t('createArticle.authRequired'),
          description: t('createArticle.authRequiredToSave'),
          variant: 'destructive',
        })
        return
      }
      const now = Date.now()
      if (now - lastDraftSaveTime < DRAFT_SAVE_COOLDOWN) {
        const remaining = Math.ceil((DRAFT_SAVE_COOLDOWN - (now - lastDraftSaveTime)) / 1000)
        toast({
          title: t('createArticle.saveCooldown') || 'Please wait',
          description: t('createArticle.saveCooldownDescription', { seconds: remaining }) || `Wait ${remaining}s`,
          variant: 'destructive',
        })
        return
      }
      setIsSavingDraft(true)
      try {
        await performSave(options ?? {})
        toast({
          title: t('draftRecovery.saved'),
          description: t('draftRecovery.savedDescription'),
        })
      } catch (error: any) {
        logger.error('[useDraftSync] Save failed:', error)
        toast({
          title: t('draftRecovery.saveError'),
          description: error?.message || t('draftRecovery.saveErrorDescription'),
          variant: 'destructive',
        })
      } finally {
        setIsSavingDraft(false)
      }
    },
    [user, lastDraftSaveTime, performSave, t, toast]
  )

  // Auto-save effect
  useEffect(() => {
    if (!user || (title.trim().length === 0 && blocks.length === 0) || isLoadingDraft || isSavingDraft || isUnmountingRef.current) {
      return
    }

    const saveToLocalStorage = () => {
      try {
        const key = `draft_${draftId || 'new'}`
        const data = {
          title,
          excerpt,
          tags,
          difficulty,
          previewImage: resolvePreviewUrl() || undefined,
          contentBlocks: blocks,
          format: 'blocknote',
          draftId,
          savedAt: new Date().toISOString(),
        }
        localStorage.setItem(key, JSON.stringify(data))
      } catch {}
    }
    saveToLocalStorage()

    const timeout = setTimeout(async () => {
      const now = Date.now()
      if (now - lastDraftSaveTime < DRAFT_SAVE_COOLDOWN) return
      if (isUnmountingRef.current) return
      try {
        const saved = await performSave({})
        if (saved) {
          setLastDraftSaveTime(Date.now())
          const key = `draft_${saved.id}`
          const oldKey = draftId ? `draft_${draftId}` : `draft_new`
          try {
            const oldData = localStorage.getItem(oldKey)
            if (oldData) {
              const parsed = JSON.parse(oldData)
              parsed.draftId = saved.id
              localStorage.setItem(key, JSON.stringify(parsed))
              if (oldKey !== key) localStorage.removeItem(oldKey)
            }
          } catch {}
        }
      } catch (error) {
        logger.error('[useDraftSync] Auto-save failed:', error)
      }
    }, 3000)

    return () => clearTimeout(timeout)
  }, [user, title, blocks, excerpt, tags, difficulty, draftId, isLoadingDraft, isSavingDraft, lastDraftSaveTime, performSave, resolvePreviewUrl])

  // Unmount: optionally save
  useEffect(() => {
    return () => {
      isUnmountingRef.current = true
      if (publishedSuccessfullyRef.current || skipSaveDraftOnUnmountRef.current) return
      // Fire-and-forget final save on unmount is omitted here to avoid async in cleanup;
      // the page can rely on the last auto-save. If you need unmount save, run it synchronously
      // or from a separate effect that tracks unmount.
    }
  }, [])

  const markPublished = useCallback(() => {
    publishedSuccessfullyRef.current = true
  }, [])

  const markSkipSaveOnUnmount = useCallback(() => {
    skipSaveDraftOnUnmountRef.current = true
  }, [])

  return {
    isSavingDraft,
    isLoadingDraft,
    lastDraftSaveTime,
    saveDraft,
    loadDraft,
    markPublished,
    markSkipSaveOnUnmount,
    loadedDraftIdRef,
    publishedSuccessfullyRef,
    skipSaveDraftOnUnmountRef,
    isUnmountingRef,
  }
}
