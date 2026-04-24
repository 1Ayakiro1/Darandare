import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams, useParams, useBlocker } from 'react-router'
import { useCommunityBasePath } from '@/hooks/useRealm'
import { useQueryClient } from '@tanstack/react-query'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { EDITOR_MOBILE_BREAKPOINT } from '@/lib/constants'
import { logger } from '@/lib/logger'
import { removeFromPersistentCache } from '@/lib/queryCache'
import { FloppyDisk, Eye, CaretRight, CaretLeft, FileText, Image, X } from '@phosphor-icons/react'
import type { Area } from 'react-easy-crop'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

import { slateToBlockNote } from '@/lib/slate-to-blocknote'
import type { Block } from '@blocknote/core'
import { useAuthStore } from '@/stores/authStore'
import { useGamificationStore } from '@/stores/gamificationStore'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Drawer } from '@/components/ui/drawer'
import { createDraft, updateDraft, getDraft } from '@/api/drafts'
import { createArticle, updateArticle, getArticle } from '@/api/articles'
import type { Article } from '@/types/article'
import { uploadImage } from '@/lib/upload'
import { normalizeR2Url } from '@/lib/r2-url-helper'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import { useAppShell } from '@/components/app-shell'
import {
  TITLE_MAX_LENGTH,
  CONTENT_MAX_LENGTH,
  TAG_MAX_LENGTH,
  MAX_TAGS,
  DRAFT_SAVE_COOLDOWN,
  UPLOAD_PREVIEW_ENABLED,
  MAX_IMAGE_SIZE,
} from '@/pages/create-edit/constants'
import { CreateArticleStepContent, CreateArticleStepMeta, CreateArticleStepPreview } from '@/pages/create-edit'
import { createCroppedImageBlob, getPlainTextFromBlocks } from '@/pages/create-edit/utils'
import { CropPreviewDialog } from '@/components/article-editor/CropPreviewDialog'
import { StickyFormBar } from '@/components/StickyFormBar'
import { useHideBarOnScrollDown } from '@/hooks/useHideBarOnScrollDown'
import { getWelcomeBlocks } from '@/lib/blocknoteWelcomeContent'

export default function EditArticlePage() {
  const navigate = useNavigate()
  const communityBase = useCommunityBasePath()
  const { setPageTitle } = useAppShell()
  const user = useAuthStore((s) => s.user)
  const registerActivity = useGamificationStore((s) => s.registerActivity)
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const isMobile = useMediaQuery(EDITOR_MOBILE_BREAKPOINT)
  const stickyBarVisible = useHideBarOnScrollDown({ enabled: isMobile, respectReducedMotion: true })

  useEffect(() => {
    const label = t('createArticle.editingTitle') || t('common.edit')
    setPageTitle(label)
    return () => setPageTitle(null)
  }, [t, setPageTitle])

  const [title, setTitle] = useState('')
  const [blocks, setBlocks] = useState<Block[]>([])
  const [excerpt, setExcerpt] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [selectedHubIds, setSelectedHubIds] = useState<string[]>([])
  const [publicationType, setPublicationType] = useState<'article' | 'tutorial' | 'discuss' | 'news'>('article')
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate')
  const [isPublishing, setIsPublishing] = useState(false)
  const [isCropDialogOpen, setIsCropDialogOpen] = useState(false)
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null)
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null)
  const [croppedImageUrl, setCroppedImageUrl] = useState<string | null>(null)
  const [croppedImageBlob, setCroppedImageBlob] = useState<Blob | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)
  const [isProcessingImage, setIsProcessingImage] = useState(false)
  const [isSavingDraft, setIsSavingDraft] = useState(false)
  const [isLoadingDraft, setIsLoadingDraft] = useState(false)
  const [draftId, setDraftId] = useState<string | null>(null)
  const [autoSaveTimeout, setAutoSaveTimeout] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [existingPreviewImageId, setExistingPreviewImageId] = useState<string | null>(null)
  const [lastDraftSaveTime, setLastDraftSaveTime] = useState<number>(0)
  const isUnmountingRef = useRef(false) // Флаг для предотвращения создания новых черновиков при размонтировании
  const publishedSuccessfullyRef = useRef(false) // При успешной публикации — не писать в localStorage при unmount, а очистить
  const userHasEditedRef = useRef(false)
  const [showExitDialog, setShowExitDialog] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [isTitleFocused, setIsTitleFocused] = useState(false)
  const [isExcerptFocused, setIsExcerptFocused] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [isExternalImageDialogOpen, setIsExternalImageDialogOpen] = useState(false)
  const [externalImageUrl, setExternalImageUrl] = useState('')
  
  // Основные переменные состояния для контента
  const [content, setContent] = useState('')
  const [contentJSON, setContentJSON] = useState<any>(null)
  const editorRef = useRef<any>(null)
  
  const excerptTextareaRef = useRef<HTMLTextAreaElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const originalImageUrlRef = useRef<string | null>(null)
  const selectedImageUrlRef = useRef<string | null>(null)
  const croppedImageUrlRef = useRef<string | null>(null)
  const loadedDraftIdRef = useRef<string | null>(null)
  // URL загруженного на R2 баннера (устанавливается сразу после кропа)
  const uploadedPreviewUrlRef = useRef<string | null>(null)

  const effectiveImageUrl = selectedImageUrl ?? originalImageUrl
  // Всегда читаем из ref — нет stale closure проблем
  const resolvePreviewUrl = useCallback(
    () => uploadedPreviewUrlRef.current || existingPreviewImageId || null,
    [existingPreviewImageId]
  )

  const hasUnsavedChanges = useCallback(() => {
    return userHasEditedRef.current
  }, [])

  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }: { currentLocation: any; nextLocation: any }) => {
        if (!hasUnsavedChanges()) return false
        // Разрешаем навигацию между шагами на той же странице (меняется только ?step=)
        if (currentLocation.pathname === nextLocation.pathname) {
          const curParams = new URLSearchParams(currentLocation.search)
          const nextParams = new URLSearchParams(nextLocation.search)
          curParams.delete('step')
          nextParams.delete('step')
          if (curParams.toString() === nextParams.toString()) return false
        }
        return true
      },
      [hasUnsavedChanges],
    ),
  )

  useEffect(() => {
    if (blocker.state === 'blocked') {
      setShowExitDialog(true)
    }
  }, [blocker.state])

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges()) {
        e.preventDefault()
        e.returnValue = ''
        return ''
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedChanges])

  const handleExitContinue = useCallback(() => {
    setShowExitDialog(false)
    if (blocker.state === 'blocked') {
      blocker.reset()
    }
  }, [blocker])

  const handleExitDiscard = useCallback(() => {
    setShowExitDialog(false)
    userHasEditedRef.current = false
    if (blocker.state === 'blocked') {
      blocker.proceed()
    } else {
      navigate(`${communityBase}/articles`, { replace: true })
    }
  }, [blocker, navigate])

  const { id } = useParams<{ id: string }>()
  const [searchParams, setSearchParams] = useSearchParams()

  // Sync currentStep from URL
  const stepFromUrl = searchParams.get('step') !== null ? Math.min(2, Math.max(0, parseInt(searchParams.get('step')!, 10) || 0)) : 0
  useEffect(() => {
    setCurrentStep(stepFromUrl)
  }, [stepFromUrl])

  // Reset agreement when leaving tags & rules step (step 2)
  useEffect(() => {
    if (currentStep !== 2) {
      setAgreedToTerms(false)
    }
  }, [currentStep])

  // Для страницы редактирования используем ID из URL параметра
  const editArticleId = id || null
  const editArticleIdRef = useRef<string | null>(id || null)
  
  useEffect(() => {
    if (id && id !== editArticleIdRef.current) {
      editArticleIdRef.current = id
    }
  }, [id])
  
  // На странице редактирования не используем draft параметры.
  // D1: Draft logic here could be unified with useDraftSync (edit mode) in future if we add articleId binding.
  const draftIdFromQuery = null
  const [isLoadingArticle, setIsLoadingArticle] = useState(false)
  const [articleToEdit, setArticleToEdit] = useState<any>(null)

  // Функция для загрузки медиа в редактор через R2
  const handleUploadMedia = useCallback(async (file: File, _type: 'image' | 'video' | 'audio'): Promise<string> => {
    if (!user) {
      throw new Error('Пользователь не авторизован')
    }

    // Для медиа используем папку 'articles', передаем articleId для правильной структуры папок
    const currentArticleId = editArticleIdRef.current || articleToEdit?.id
    const result = await uploadImage(file, 'articles', undefined, currentArticleId || undefined)
    return result.url
  }, [user, articleToEdit])

  // Обертка с правильной сигнатурой для EditArticleStepContent
  const handleUpload = useCallback(async (file: File): Promise<string> => {
    return handleUploadMedia(file, 'image')
  }, [handleUploadMedia])

  // uploadPreviewImageAsset: возвращает URL из ref (загружен сразу после кропа).
  // Fallback: если загрузка после кропа не удалась и blob ещё в состоянии — пробуем загрузить сейчас.
  const uploadPreviewImageAsset = useCallback(async (): Promise<string | null> => {
    // Приоритет 1: URL уже загружен (сразу после кропа или внешний)
    const refUrl = uploadedPreviewUrlRef.current
    if (refUrl) {
      logger.debug('[EditArticlePage] uploadPreviewImageAsset → returning URL from ref:', { url: refUrl })
      return refUrl
    }
    // Приоритет 2: существующее изображение (не меняли баннер)
    if (existingPreviewImageId) {
      logger.debug('[EditArticlePage] uploadPreviewImageAsset → returning existing preview:', { url: existingPreviewImageId })
      return existingPreviewImageId
    }
    // Приоритет 3: fallback — blob ещё в состоянии (загрузка после кропа не удалась)
    if (croppedImageBlob && UPLOAD_PREVIEW_ENABLED) {
      logger.debug('[EditArticlePage] uploadPreviewImageAsset → fallback: uploading blob that survived crop failure')
      try {
        const file = new File([croppedImageBlob], `article-preview-${Date.now()}.jpg`, {
          type: croppedImageBlob.type || 'image/jpeg',
        })
        const currentArticleId = editArticleIdRef.current || articleToEdit?.id || draftId || undefined
        const result = await uploadImage(file, 'articles', undefined, currentArticleId)
        const normalizedUrl = normalizeR2Url(result.url) ?? result.url
        logger.debug('[EditArticlePage] Fallback upload successful:', { url: normalizedUrl })
        uploadedPreviewUrlRef.current = normalizedUrl
        setExistingPreviewImageId(normalizedUrl)
        setCroppedImageBlob(null)
        return normalizedUrl
      } catch (err) {
        logger.error('[EditArticlePage] Fallback upload also failed:', err)
        return null
      }
    }
    logger.debug('[EditArticlePage] uploadPreviewImageAsset → no preview image available')
    return null
  }, [existingPreviewImageId, croppedImageBlob, articleToEdit, draftId])

  const applyExternalImageUrl = useCallback(() => {
    const url = externalImageUrl.trim()
    if (!url.startsWith('http')) {
      toast.error(t('createArticle.invalidImageUrl') || t('common.error'))
      return
    }
    setOriginalImageUrl(url)
    setSelectedImageUrl(url)
    setCroppedImageUrl(url)
    setCroppedImageBlob(null)
    setExistingPreviewImageId(url)
    uploadedPreviewUrlRef.current = url // Внешний URL = уже «загружен»
    setIsExternalImageDialogOpen(false)
  }, [externalImageUrl, toast, t])

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim()
    if (!trimmedTag) return
    
    // Проверяем лимит количества тегов
    if (tags.length >= MAX_TAGS) {
      toast.error(t('createArticle.maxTagsReached') || 'Maximum tags reached')
      return
    }
    
    if (!tags.includes(trimmedTag)) {
      // Ограничиваем длину тега
      const limitedTag = trimmedTag.slice(0, TAG_MAX_LENGTH)
      if (limitedTag.length < trimmedTag.length) {
        toast.error(t('createArticle.tagTooLong') || 'Tag too long')
      }
      setTags([...tags, limitedTag])
      setTagInput('')
      userHasEditedRef.current = true
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove))
    userHasEditedRef.current = true
  }

  // Auto-resize textarea for excerpt
  const adjustTextareaHeight = useCallback(() => {
    const textarea = excerptTextareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${textarea.scrollHeight}px`
    }
  }, [])

  useEffect(() => {
    adjustTextareaHeight()
  }, [excerpt, adjustTextareaHeight])

  // Загрузка статьи для редактирования (обязательно для EditArticlePage)
  useEffect(() => {
    const targetEditId = editArticleIdRef.current || id
    if (targetEditId && user && !isLoadingArticle && !articleToEdit) {
      setIsLoadingArticle(true)
      getArticle(targetEditId)
        .then(async (article) => {
          if (article) {
            // Проверяем, что пользователь является автором статьи (сравниваем по id/uuid/username)
            const userIdStr = user?.id ? String(user.id) : null
            const authorIdStr = article.author?.id ? String(article.author.id) : null
            const isAuthor =
              (userIdStr && authorIdStr && userIdStr === authorIdStr) ||
              (article.author?.uuid && userIdStr && String(article.author.uuid) === userIdStr) ||
              (article.author?.username && user.username && article.author.username === user.username)

            if (!isAuthor) {
              toast.error(t('createArticle.editNotAuthorized') || 'Not authorized')
              navigate(`${communityBase}/articles`, { replace: true })
              return
            }
            
            setArticleToEdit(article)
            setTitle(article.title)
            setExcerpt(article.excerpt || '')
            
            // Преобразуем теги из JSON или массива
            if (article.tags) {
              if (Array.isArray(article.tags)) {
                setTags(article.tags)
              } else if (typeof article.tags === 'string') {
                try {
                  const parsed = JSON.parse(article.tags)
                  setTags(Array.isArray(parsed) ? parsed : [])
                } catch {
                  setTags([])
                }
              } else {
                setTags([])
              }
            }
            
            // Преобразуем difficulty из backend формата в frontend
            const difficultyMap: Record<string, 'beginner' | 'intermediate' | 'advanced'> = {
              easy: 'beginner',
              medium: 'intermediate',
              hard: 'advanced',
            }
            if (article.difficulty && difficultyMap[article.difficulty]) {
              setDifficulty(difficultyMap[article.difficulty])
            }

            if (article.hubs?.length) {
              setSelectedHubIds(article.hubs.map((h) => h.id))
            }

            if (article.publicationType && ['article', 'tutorial', 'discuss', 'news'].includes(article.publicationType)) {
              setPublicationType(article.publicationType)
            }
            
            // Устанавливаем превью изображение
            if (article.previewImage) {
              // Нормализуем R2 URL (S3 endpoint → публичный), чтобы избежать CORS
              const normalizedPreview = normalizeR2Url(article.previewImage) ?? article.previewImage
              setExistingPreviewImageId(normalizedPreview)
              uploadedPreviewUrlRef.current = normalizedPreview // URL уже в R2
              setOriginalImageUrl(normalizedPreview)
              setSelectedImageUrl(normalizedPreview)
              setCroppedImageUrl(normalizedPreview)
              originalImageUrlRef.current = normalizedPreview
              selectedImageUrlRef.current = normalizedPreview
              croppedImageUrlRef.current = normalizedPreview
            }
            
            // Преобразуем контент в формат BlockNote
            if (article.blockNoteBlocks && article.blockNoteBlocks.length > 0) {
              setBlocks(article.blockNoteBlocks as any)
            } else if (article.content) {
              try {
                const raw = article.content
                if (Array.isArray(raw)) {
                  setBlocks(slateToBlockNote(raw) as any)
                } else if (typeof raw === 'string') {
                   const s = raw.trim()
                   if (s.startsWith('[') || s.startsWith('{')) {
                      const parsed = JSON.parse(s)
                      if (Array.isArray(parsed)) {
                        setBlocks(slateToBlockNote(parsed) as any)
                      } else if (parsed && parsed.format === 'blocknote' && Array.isArray(parsed.blocks)) {
                        setBlocks(parsed.blocks as any)
                      }
                   }
                }
              } catch (error) {
                logger.error('[EditArticlePage] Failed to parse article content:', error)
                setBlocks([])
              }
            }
            
            logger.debug('[EditArticlePage] Article loaded for editing:', { articleId: article.id })
          } else {
            toast.error(t('createArticle.articleNotFound') || 'Article not found')
            navigate(`${communityBase}/articles`, { replace: true })
          }
        })
        .catch((error) => {
          logger.error('[CreateArticlePage] Failed to load article for editing:', error)
          toast.error(t('createArticle.loadError') || 'Error loading article')
          navigate(`${communityBase}/articles`, { replace: true })
        })
        .finally(() => {
          setIsLoadingArticle(false)
        })
    }
  }, [editArticleIdRef, user, isLoadingArticle, articleToEdit, navigate, toast, t])


  // Автоматическое сохранение черновика при изменении контента (debounced)
  useEffect(() => {
    // Очищаем предыдущий таймаут
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout)
    }

    // Не сохраняем если:
    // - Пользователь не авторизован
    // - Нет контента (ни заголовка, ни текста)
    // - Идет загрузка черновика
    // - Идет сохранение черновика
    // Не сохраняем, если:
    // 1. Пользователь не авторизован
    // 2. Нет контента
    // 3. Идет загрузка черновика
    // 4. Уже идет сохранение (чтобы избежать дубликатов)
    // 5. Идет размонтирование компонента
    if (!user || (title.trim().length === 0 && getPlainTextFromBlocks(blocks).trim().length === 0) || isLoadingDraft || isSavingDraft || isLoadingArticle || isUnmountingRef.current) {
      return
    }

    // Сначала сохраняем в localStorage сразу (для быстрого восстановления)
    // Это делается независимо от сохранения на бэкенд
    try {
      const currentTitle = title
      const currentBlocks = blocks
      const currentExcerpt = excerpt
      const currentTags = tags
      const currentDifficulty = difficulty
      const currentDraftId = draftId
      
      // Получаем JSON из редактора
      let currentContentJSON = contentJSON
      if (editorRef.current) {
        try {
          currentContentJSON = editorRef.current.getJSON()
        } catch (e) {
          // Игнорируем ошибки
        }
      }
      
      const hasBlockContent = currentBlocks.length > 0 && (currentBlocks.length > 1 || (currentBlocks[0]?.content && Array.isArray(currentBlocks[0].content) && currentBlocks[0].content.length > 0))
      const hasContent = currentTitle.trim() || (typeof currentContentJSON === 'string' ? currentContentJSON.trim() : false) || currentExcerpt.trim() || hasBlockContent
      if (hasContent) {
        const previewImage = resolvePreviewUrl()
        const localStorageKey = `draft_${currentDraftId || 'new'}`
        const localStorageData = {
          title: currentTitle,
          excerpt: currentExcerpt,
          tags: currentTags,
          difficulty: currentDifficulty,
          previewImage: previewImage || undefined,
          contentHTML: content,
          contentJSON: currentContentJSON,
          contentBlocks: currentBlocks,
          draftId: currentDraftId,
          savedAt: new Date().toISOString(),
        }
        localStorage.setItem(localStorageKey, JSON.stringify(localStorageData))
        logger.debug('[CreateArticlePage] Auto-saved to localStorage:', { key: localStorageKey })
      }
    } catch (localStorageError) {
      logger.warn('[CreateArticlePage] Failed to auto-save to localStorage:', localStorageError)
    }

    // Устанавливаем новый таймаут для автоматического сохранения на бэкенд (через 3 секунды после последнего изменения)
    const timeout = setTimeout(async () => {
      // Проверяем cooldown для предотвращения спама
      const now = Date.now()
      const timeSinceLastSave = now - lastDraftSaveTime
      if (timeSinceLastSave < DRAFT_SAVE_COOLDOWN) {
        logger.debug('[CreateArticlePage] Auto-save skipped due to cooldown:', {
          timeSinceLastSave,
          cooldown: DRAFT_SAVE_COOLDOWN,
        })
        return
      }
      
      try {
        // Получаем актуальные значения из refs и state
        const currentTitle = title
        const currentBlocks = blocks
        const currentContentJSON = contentJSON
        const currentExcerpt = excerpt
        const currentTags = tags
        const currentDifficulty = difficulty
        const currentPreviewImage = resolvePreviewUrl()
        const currentDraftId = draftId

        // Removed editorRef usage
        
        // Функция для преобразования difficulty из frontend в backend формат
        const mapDifficultyToBackend = (diff: 'beginner' | 'intermediate' | 'advanced'): 'easy' | 'medium' | 'hard' => {
          const mapping: Record<'beginner' | 'intermediate' | 'advanced', 'easy' | 'medium' | 'hard'> = {
            beginner: 'easy',
            intermediate: 'medium',
            advanced: 'hard',
          };
          return mapping[diff] || 'medium';
        };

        // Формируем данные для сохранения (не передаем previewImage, если его нет)
        // Для черновиков используем дефолтные значения если поля пустые, чтобы избежать ошибок валидации
        const draftTitle = currentTitle.trim() || t('createArticle.untitledDraft');
        // Убеждаемся, что title имеет минимум 10 символов для черновика (если меньше, добавляем пробелы)
        const finalDraftTitle = draftTitle.length < 10 ? draftTitle.padEnd(10, ' ') : draftTitle;
        
        const contentPayload = {
            format: 'blocknote',
            blocks: currentBlocks
        }
        
        const draftData: any = {
          title: finalDraftTitle,
          content: contentPayload,
          excerpt: currentExcerpt.trim() || ' ', // Используем пробел вместо null для черновиков
          tags: currentTags,
          difficulty: mapDifficultyToBackend(currentDifficulty),
        }

        // Добавляем previewImage только если он есть
        if (currentPreviewImage) {
          draftData.previewImage = currentPreviewImage
          draftData.preview_image = currentPreviewImage // snake_case
        }

        // ВАЖНО: Сначала сохраняем в localStorage для быстрого восстановления при потере соединения
        // Это делается ВСЕГДА, даже если не будет сохранения на бэкенд
        const localStorageKey = `draft_${currentDraftId || 'new'}`
        try {
          const localStorageData = {
            title: currentTitle,
            excerpt: currentExcerpt,
            tags: currentTags,
            difficulty: currentDifficulty,
            previewImage: currentPreviewImage || undefined,
            contentHTML: currentContentJSON,
            contentJSON: currentContentJSON,
            contentBlocks: currentBlocks,
            draftId: currentDraftId,
            savedAt: new Date().toISOString(),
          }
          localStorage.setItem(localStorageKey, JSON.stringify(localStorageData))
          logger.debug('[CreateArticlePage] Saved draft to localStorage (auto-save):', { key: localStorageKey })
        } catch (localStorageError) {
          logger.warn('[CreateArticlePage] Failed to save draft to localStorage:', localStorageError)
          // Продолжаем сохранение на бэкенд даже если localStorage не работает
        }

        // Затем сохраняем черновик на бэкенд (если не идет размонтирование)
        // НЕ создаем новый черновик, если уже идет размонтирование
        if (isUnmountingRef.current) {
          logger.debug('[CreateArticlePage] Skipping backend save on unmount during auto-save')
          return
        }
        
        let saved: Article
        if (currentDraftId) {
          try {
            // Пытаемся обновить существующий черновик
            saved = await updateDraft(currentDraftId, draftData)
            logger.debug('[CreateArticlePage] Updated existing draft:', { id: saved.id })
          } catch (error: any) {
            // Если черновик не найден, проверяем существование перед созданием нового
            if (error?.message?.includes('Draft not found') || error?.message?.includes('not found')) {
              logger.warn('[CreateArticlePage] Draft not found, checking for existing drafts before creating new one:', { currentDraftId })
              
              // Проверяем, нет ли уже черновика с таким же содержимым
              try {
                const { getDrafts } = await import('@/api/drafts')
                const existingDrafts = await getDrafts(0, 10)
                
                // Ищем черновик с таким же заголовком и автором
                const similarDraft = existingDrafts.find(d => 
                  d.title.trim() === finalDraftTitle.trim() && 
                  d.author.id === user.id
                )
                
                if (similarDraft) {
                  logger.debug('[CreateArticlePage] Found similar draft, updating it instead:', { id: similarDraft.id })
                  saved = await updateDraft(similarDraft.id, draftData)
                  setDraftId(saved.id)
                } else {
                  // Создаем новый только если нет похожего
                  logger.warn('[CreateArticlePage] Creating new draft after not found:', { currentDraftId })
                  saved = await createDraft(draftData)
                  setDraftId(saved.id)
                }
              } catch (checkError) {
                // Если проверка не удалась, создаем новый
                logger.warn('[CreateArticlePage] Failed to check existing drafts, creating new one:', checkError)
                saved = await createDraft(draftData)
                setDraftId(saved.id)
              }
              
              // Обновляем localStorage с новым ID
              try {
                const newLocalStorageKey = `draft_${saved.id}`
                const oldKey = `draft_${currentDraftId}`
                const oldData = localStorage.getItem(oldKey)
                if (oldData) {
                  const parsedData = JSON.parse(oldData)
                  parsedData.draftId = saved.id
                  localStorage.setItem(newLocalStorageKey, JSON.stringify(parsedData))
                  localStorage.removeItem(oldKey)
                }
              } catch (localStorageError) {
                logger.warn('[CreateArticlePage] Failed to update localStorage after draft recreation:', localStorageError)
              }
            } else {
              throw error
            }
          }
        } else {
          // Если нет draftId, проверяем существование похожего черновика перед созданием
          try {
            const { getDrafts } = await import('@/api/drafts')
            const existingDrafts = await getDrafts(0, 10)
            
            // Ищем черновик с таким же заголовком и автором
            const similarDraft = existingDrafts.find(d => 
              d.title.trim() === finalDraftTitle.trim() && 
              d.author.id === user.id &&
              // Проверяем, что это действительно похожий черновик (недавно обновленный)
              (d.updatedAt ? new Date(d.updatedAt).getTime() > Date.now() - 60000 : false) // В течение последней минуты
            )
            
            if (similarDraft) {
              logger.debug('[CreateArticlePage] Found similar draft, updating it instead of creating new:', { id: similarDraft.id })
              saved = await updateDraft(similarDraft.id, draftData)
              setDraftId(saved.id)
            } else {
              // Создаем новый только если нет похожего
              logger.debug('[CreateArticlePage] Creating new draft (no similar found)')
              saved = await createDraft(draftData)
              setDraftId(saved.id)
            }
          } catch (checkError) {
            // Если проверка не удалась, создаем новый
            logger.warn('[CreateArticlePage] Failed to check existing drafts, creating new one:', checkError)
            saved = await createDraft(draftData)
            setDraftId(saved.id)
          }
        }

        setDraftId(saved.id)
        setLastDraftSaveTime(Date.now())
        
        // Обновляем localStorage с актуальным ID
        if (saved.id) {
          try {
            const newLocalStorageKey = `draft_${saved.id}`
            const oldKey = currentDraftId ? `draft_${currentDraftId}` : localStorageKey
            const oldData = localStorage.getItem(oldKey)
            if (oldData) {
              const parsedData = JSON.parse(oldData)
              parsedData.draftId = saved.id
              localStorage.setItem(newLocalStorageKey, JSON.stringify(parsedData))
              if (oldKey !== newLocalStorageKey) {
                localStorage.removeItem(oldKey) // Удаляем старый ключ
              }
            }
          } catch (error) {
            logger.warn('[CreateArticlePage] Failed to update localStorage key:', error)
          }
        }
        
        // Обновляем URL в query params
        const nextParams = new URLSearchParams(searchParams)
        nextParams.set('draft', saved.id)
        setSearchParams(nextParams, { replace: true })
        loadedDraftIdRef.current = String(saved.id)

        // Инвалидируем кэш черновиков, чтобы они сразу появились в списке
        queryClient.invalidateQueries({ queryKey: ['drafts'] })

        logger.debug('[CreateArticlePage] Auto-saved draft:', { id: saved.id })
      } catch (error: any) {
        logger.error('[CreateArticlePage] Failed to auto-save draft:', error)
        // Если черновик не найден, пытаемся создать новый (только для автосохранения)
        // НЕ создаем новый черновик, если уже идет размонтирование
        if ((error?.message?.includes('Draft not found') || error?.message?.includes('not found')) && !isUnmountingRef.current) {
          try {
            logger.warn('[CreateArticlePage] Draft not found in auto-save, creating new one')
            // Пересоздаем данные для сохранения из текущего state
            const retryTitle = title
            const retryContent = content
            const retryExcerpt = excerpt
            const retryTags = tags
            const retryDifficulty = difficulty
            const retryPreviewImage = resolvePreviewUrl()
            const retryDraftId = draftId
            
            // Получаем JSON из редактора
            let retryEditorJSON: any = null
            if (editorRef.current) {
              try {
                retryEditorJSON = editorRef.current.getJSON()
              } catch (e) {
                logger.warn('[CreateArticlePage] Failed to get JSON for retry:', e)
              }
            }
            
            const retryFinalContentJSON = retryEditorJSON || contentJSON
            
            // Создаем contentDocument
            let retryContentDocument: any[] = []
            if (retryFinalContentJSON && retryFinalContentJSON.type === 'doc' && Array.isArray(retryFinalContentJSON.content)) {
              retryContentDocument = retryFinalContentJSON.content.map((node: any) => {
                if (node.type === 'paragraph' && Array.isArray(node.content)) {
                  const children = node.content
                    .filter((child: any) => child.type === 'text')
                    .map((child: any) => ({ text: child.text || '' }))
                  return {
                    type: 'paragraph',
                    children: children.length > 0 ? children : [{ text: '' }],
                  }
                }
                return {
                  type: 'paragraph',
                  children: [{ text: '' }],
                }
              }).filter((block: any) => block !== null)
            } else if (Array.isArray(retryFinalContentJSON)) {
              retryContentDocument = retryFinalContentJSON
            } else {
              const plainText = typeof retryContent === 'string' ? retryContent : ''
              retryContentDocument = [
                {
                  type: 'paragraph',
                  children: [{ text: plainText || '' }],
                },
              ]
            }
            
            if (!Array.isArray(retryContentDocument) || retryContentDocument.length === 0) {
              retryContentDocument = [
                {
                  type: 'paragraph',
                  children: [{ text: '' }],
                },
              ]
            }
            
            const mapDifficultyToBackend = (diff: 'beginner' | 'intermediate' | 'advanced'): 'easy' | 'medium' | 'hard' => {
              const mapping: Record<'beginner' | 'intermediate' | 'advanced', 'easy' | 'medium' | 'hard'> = {
                beginner: 'easy',
                intermediate: 'medium',
                advanced: 'hard',
              };
              return mapping[diff] || 'medium';
            };
            
            const retryDraftTitle = retryTitle.trim() || t('createArticle.untitledDraft');
            const retryFinalDraftTitle = retryDraftTitle.length < 10 ? retryDraftTitle.padEnd(10, ' ') : retryDraftTitle;
            
            const retryDraftData: any = {
              title: retryFinalDraftTitle,
              content: retryContentDocument,
              excerpt: retryExcerpt.trim() || ' ',
              tags: retryTags,
              difficulty: mapDifficultyToBackend(retryDifficulty),
            }
            
            if (retryPreviewImage) {
              retryDraftData.previewImage = retryPreviewImage
              retryDraftData.preview_image = retryPreviewImage
            }
            
            const newDraft = await createDraft(retryDraftData)
            setDraftId(newDraft.id)
            setLastDraftSaveTime(Date.now())
            // Обновляем localStorage с новым ID
            try {
              const newLocalStorageKey = `draft_${newDraft.id}`
              const oldKey = `draft_${retryDraftId || 'new'}`
              const oldData = localStorage.getItem(oldKey)
              if (oldData) {
                const parsedData = JSON.parse(oldData)
                parsedData.draftId = newDraft.id
                localStorage.setItem(newLocalStorageKey, JSON.stringify(parsedData))
                if (oldKey !== newLocalStorageKey) {
                  localStorage.removeItem(oldKey)
                }
              }
            } catch (localStorageError) {
              logger.warn('[CreateArticlePage] Failed to update localStorage after auto-save draft recreation:', localStorageError)
            }
            logger.debug('[CreateArticlePage] Auto-saved new draft after recreation:', { id: newDraft.id })
          } catch (createError) {
            logger.error('[CreateArticlePage] Failed to create new draft in auto-save:', createError)
          }
        }
        // Не показываем toast при ошибке автосохранения, чтобы не раздражать пользователя
      }
    }, 3000) // 3 секунды задержка

    setAutoSaveTimeout(timeout)

    // Очищаем таймаут при размонтировании
    return () => {
      if (timeout) {
        clearTimeout(timeout)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, content, contentJSON, excerpt, tags, difficulty, existingPreviewImageId, draftId, user, isLoadingDraft, isSavingDraft, isLoadingArticle])


  const handleSaveDraft = async () => {
    const currentUser = useAuthStore.getState().user

    if (!currentUser) {
      toast.error(t('createArticle.authRequired'))
      navigate('/auth')
      return
    }

    // Проверяем cooldown для предотвращения спама
    const now = Date.now()
    const timeSinceLastSave = now - lastDraftSaveTime
    if (timeSinceLastSave < DRAFT_SAVE_COOLDOWN) {
      toast.warning(t('createArticle.saveCooldown') || 'Please wait')
      return
    }

    const hasTitle = Boolean(title.trim())
    const plainText = getPlainTextFromBlocks(blocks)
    const hasBody = plainText.length > 0

    if (!hasTitle && !hasBody) {
      toast.error(t('createArticle.addContentFirst'))
      return
    }

    setIsSavingDraft(true)

    try {
      let previewImageUrl: string | null = null

      try {
        previewImageUrl = await uploadPreviewImageAsset()
        logger.debug('[CreateArticlePage] Preview image uploaded for draft:', { previewImageUrl })
      } catch (error) {
        logger.error('[CreateArticlePage] Preview upload failed, continuing without image:', error)
        // Продолжаем сохранение черновика даже если загрузка изображения не удалась
        // Используем existingPreviewImageId если есть
        previewImageUrl = resolvePreviewUrl()
        toast.error(t('createArticle.imageUploadFailed'))
        // НЕ прерываем сохранение - продолжаем без изображения
      }

      // Removed editorRef usage
      
        // Функция для преобразования difficulty из frontend в backend формат
        const mapDifficultyToBackend = (diff: 'beginner' | 'intermediate' | 'advanced'): 'easy' | 'medium' | 'hard' => {
          const mapping: Record<'beginner' | 'intermediate' | 'advanced', 'easy' | 'medium' | 'hard'> = {
            beginner: 'easy',
            intermediate: 'medium',
            advanced: 'hard',
          };
          return mapping[diff] || 'medium';
        };

        // Формируем данные для сохранения (не передаем previewImage, если его нет)
        // Для черновиков используем дефолтные значения если поля пустые, чтобы избежать ошибок валидации
        const draftTitle = title.trim() || t('createArticle.untitledDraft');
        // Убеждаемся, что title имеет минимум 10 символов для черновика (если меньше, добавляем пробелы)
        const finalDraftTitle = draftTitle.length < 10 ? draftTitle.padEnd(10, ' ') : draftTitle;
        
        const contentPayload = {
            format: 'blocknote',
            blocks: blocks
        }
        
        const draftData: any = {
          title: finalDraftTitle,
          content: contentPayload,
        excerpt: excerpt.trim() || ' ', // Используем пробел вместо null для черновиков
        tags,
        difficulty: mapDifficultyToBackend(difficulty),
      }

      // Всегда передаём previewImage (включая null для удаления баннера)
      draftData.previewImage = previewImageUrl
      draftData.preview_image = previewImageUrl // snake_case для бэка

      let saved: Article
      if (draftId) {
        try {
          // Пытаемся обновить существующий черновик
          saved = await updateDraft(draftId, draftData)
          logger.debug('[CreateArticlePage] Updated existing draft (manual save):', { id: saved.id })
        } catch (error: any) {
          // Если черновик не найден, проверяем существование похожего перед созданием
          if (error?.message?.includes('Draft not found') || error?.message?.includes('not found')) {
            logger.warn('[CreateArticlePage] Draft not found, checking for existing drafts before creating:', { draftId })
            
            try {
              const { getDrafts } = await import('@/api/drafts')
              const existingDrafts = await getDrafts(0, 10)
              
              // Ищем черновик с таким же заголовком и автором
              const similarDraft = existingDrafts.find(d => 
                d.title.trim() === finalDraftTitle.trim() && 
                d.author.id === currentUser.id
              )
              
              if (similarDraft) {
                logger.debug('[CreateArticlePage] Found similar draft, updating it instead:', { id: similarDraft.id })
                saved = await updateDraft(similarDraft.id, draftData)
                setDraftId(saved.id)
              } else {
                // Создаем новый только если нет похожего
                logger.warn('[CreateArticlePage] Creating new draft after not found:', { draftId })
                saved = await createDraft(draftData)
                setDraftId(saved.id)
              }
            } catch (checkError) {
              // Если проверка не удалась, создаем новый
              logger.warn('[CreateArticlePage] Failed to check existing drafts, creating new one:', checkError)
              saved = await createDraft(draftData)
              setDraftId(saved.id)
            }
          } else {
            throw error
          }
        }
      } else {
        // Если нет draftId, проверяем существование похожего черновика перед созданием
        try {
          const { getDrafts } = await import('@/api/drafts')
          const existingDrafts = await getDrafts(0, 10)
          
          // Ищем черновик с таким же заголовком и автором
          const similarDraft = existingDrafts.find(d => 
            d.title.trim() === finalDraftTitle.trim() && 
            d.author.id === currentUser.id
          )
          
          if (similarDraft) {
            logger.debug('[CreateArticlePage] Found similar draft, updating it instead of creating new (manual save):', { id: similarDraft.id })
            saved = await updateDraft(similarDraft.id, draftData)
            setDraftId(saved.id)
          } else {
            // Создаем новый только если нет похожего
            logger.debug('[CreateArticlePage] Creating new draft (no similar found, manual save)')
            saved = await createDraft(draftData)
            setDraftId(saved.id)
          }
        } catch (checkError) {
          // Если проверка не удалась, создаем новый
          logger.warn('[CreateArticlePage] Failed to check existing drafts, creating new one (manual save):', checkError)
          saved = await createDraft(draftData)
          setDraftId(saved.id)
        }
      }

      setDraftId(saved.id)
      setLastDraftSaveTime(Date.now())
      // Сохраняем URL изображения (теперь это строка, а не ID)
      setExistingPreviewImageId(saved.previewImage || null)
      if (saved.previewImage) {
        setCroppedImageUrl(saved.previewImage)
        croppedImageUrlRef.current = saved.previewImage
      }

      const nextParams = new URLSearchParams(searchParams)
      nextParams.set('draft', saved.id)
      setSearchParams(nextParams, { replace: true })
      loadedDraftIdRef.current = String(saved.id)

      // Инвалидируем кэш черновиков, чтобы они сразу появились в списке
      queryClient.invalidateQueries({ queryKey: ['drafts'] })

      // Помечаем черновик как намеренно сохраненный и очищаем localStorage
      try {
        const draftKeys = Object.keys(localStorage).filter(k => k.startsWith('draft_'))
        draftKeys.forEach(k => {
          sessionStorage.setItem(`draft_intentionally_saved_${k}`, 'true')
        })
        // Очищаем localStorage после сохранения в базу
        draftKeys.forEach(k => {
          localStorage.removeItem(k)
        })
      } catch (e) {
        logger.warn('[EditArticlePage] Failed to set intentionally saved flag:', e)
      }

      toast.success(t('createArticle.draftSaved'))
    } catch (error: unknown) {
      logger.error('Failed to save draft', error)
      const message =
        typeof error === 'object' && error && 'response' in error
          ? (error as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message
          : error instanceof Error
            ? error.message
            : undefined
      toast.error(message || t('createArticle.unableToSaveDraft'))
    } finally {
      setIsSavingDraft(false)
    }
  }

  const resetPreviewImage = useCallback(() => {
    const revokeIfObjectUrl = (url: string | null) => {
      if (url && url.startsWith('blob:')) {
        URL.revokeObjectURL(url)
      }
    }

    if (selectedImageUrl && selectedImageUrl !== originalImageUrl) {
      revokeIfObjectUrl(selectedImageUrl)
    }
    if (originalImageUrl) {
      revokeIfObjectUrl(originalImageUrl)
    }
    if (croppedImageUrl) {
      revokeIfObjectUrl(croppedImageUrl)
    }
    setOriginalImageUrl(null)
    setSelectedImageUrl(null)
    setCroppedImageUrl(null)
    setCroppedImageBlob(null)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    setIsCropDialogOpen(false)
    setIsProcessingImage(false)
    setExistingPreviewImageId(null)
    uploadedPreviewUrlRef.current = null // Сброс загруженного URL
  }, [croppedImageUrl, originalImageUrl, selectedImageUrl])

  const handleImageSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error(t('createArticle.unsupportedFile'))
      return
    }

    // Валидация размера файла (2 МБ)
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error(t('createArticle.fileTooLarge') || 'File too large')
      event.target.value = ''
      return
    }

    resetPreviewImage()

    const url = URL.createObjectURL(file)
    setOriginalImageUrl(url)
    setSelectedImageUrl(url)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    setIsCropDialogOpen(true)
    event.target.value = ''
  }

  const onCropComplete = useCallback((_croppedArea: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels)
  }, [])

  const handleConfirmCrop = useCallback(async () => {
    const sourceUrl = selectedImageUrl ?? originalImageUrl
    if (!sourceUrl || !croppedAreaPixels) {
      return
    }

    try {
      setIsProcessingImage(true)
      const blob = await createCroppedImageBlob(sourceUrl, croppedAreaPixels)
      if (croppedImageUrl) {
        URL.revokeObjectURL(croppedImageUrl)
      }
      const objectUrl = URL.createObjectURL(blob)
      setCroppedImageBlob(blob)
      setCroppedImageUrl(objectUrl)
      setIsCropDialogOpen(false)
      setSelectedImageUrl(null)
      setCrop({ x: 0, y: 0 })
      setZoom(1)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      // СРАЗУ загружаем на R2 — не ждём publish/draft-save
      if (UPLOAD_PREVIEW_ENABLED) {
        try {
          const file = new File([blob], `article-preview-${Date.now()}.jpg`, {
            type: blob.type || 'image/jpeg',
          })
          const currentArticleId = editArticleIdRef.current || articleToEdit?.id || draftId || undefined
          const result = await uploadImage(file, 'articles', undefined, currentArticleId)
          const normalizedUrl = normalizeR2Url(result.url) ?? result.url
          logger.debug('[EditArticlePage] Preview uploaded immediately after crop:', { url: normalizedUrl, originalUrl: result.url })
          uploadedPreviewUrlRef.current = normalizedUrl
          setExistingPreviewImageId(normalizedUrl)
          setCroppedImageBlob(null) // blob больше не нужен — URL уже в ref
        } catch (uploadError) {
          logger.error('[EditArticlePage] Immediate upload after crop failed:', uploadError)
          toast.error(t('createArticle.imageUploadFailed'))
          // Blob остаётся в состоянии — fallback при publish
        }
      }
    } catch (error) {
      logger.error('Failed to crop image', error)
      toast.error(t('createArticle.imageProcessingFailed'))
    } finally {
      setIsProcessingImage(false)
    }
  }, [croppedAreaPixels, croppedImageUrl, originalImageUrl, selectedImageUrl, toast, articleToEdit, draftId])

  const handleCancelCrop = useCallback(() => {
    setIsCropDialogOpen(false)
    setIsProcessingImage(false)
    if (!croppedImageUrl && originalImageUrl) {
      if (originalImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(originalImageUrl)
      }
      setOriginalImageUrl(null)
      setCroppedImageBlob(null)
    }
    if (selectedImageUrl && selectedImageUrl !== originalImageUrl) {
      if (selectedImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(selectedImageUrl)
      }
    }
    setSelectedImageUrl(null)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    if (!croppedImageBlob && !croppedImageUrl && fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [croppedImageBlob, croppedImageUrl, originalImageUrl, selectedImageUrl])

  const handleAdjustCrop = useCallback(() => {
    // Для редактирования: если нет originalImageUrl, но есть croppedImageUrl (существующее изображение),
    // используем croppedImageUrl как источник для кропа
    const sourceUrl = originalImageUrl || croppedImageUrl
    if (!sourceUrl) return
    setOriginalImageUrl(sourceUrl)
    setSelectedImageUrl(sourceUrl)
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setCroppedAreaPixels(null)
    setIsCropDialogOpen(true)
  }, [originalImageUrl, croppedImageUrl])

  useEffect(() => {
    // На странице редактирования не загружаем черновики (draftIdFromQuery всегда null)
    if (!draftIdFromQuery) {
      loadedDraftIdRef.current = null
      return
    }

    // Если этот черновик уже загружен, не загружаем снова
    if (loadedDraftIdRef.current === draftIdFromQuery) {
      logger.debug('[CreateArticlePage] Draft already loaded, skipping:', { draftId: draftIdFromQuery })
      return
    }

    let cancelled = false

    const loadDraft = async () => {
      // На странице редактирования draftIdFromQuery всегда null, поэтому этот код не выполнится
      if (!draftIdFromQuery) {
        setIsLoadingDraft(false)
        return
      }
      
      setIsLoadingDraft(true)
      try {
        // Строгая проверка типа для TypeScript
        if (draftIdFromQuery === null || draftIdFromQuery === undefined || typeof draftIdFromQuery !== 'string') {
          setIsLoadingDraft(false)
          return
        }
        logger.debug('[CreateArticlePage] Loading draft from database:', { draftId: draftIdFromQuery })
        const draft = await getDraft(draftIdFromQuery)
        if (cancelled || !draft) {
          logger.warn('[CreateArticlePage] Draft not found or cancelled:', { draftId: draftIdFromQuery, draft })
          return
        }

        logger.debug('[CreateArticlePage] Draft loaded successfully, populating fields:', { 
          draftId: draft.id,
          hasTitle: !!draft.title,
          hasContent: !!draft.content,
          hasContentJSON: !!draft.contentJSON
        })

        loadedDraftIdRef.current = draftIdFromQuery
        setDraftId(draft.id)
        setTitle(draft.title ?? '')
        
        // Используем contentJSON если есть, иначе конвертируем HTML
        if (draft.contentJSON) {
          logger.debug('[CreateArticlePage] Using contentJSON for editor initialization', {
            hasType: !!draft.contentJSON.type,
            type: draft.contentJSON.type,
            isArray: Array.isArray(draft.contentJSON),
            hasDocument: !!(draft.contentJSON.document || draft.contentJSON.document)
          })
          
          // Преобразуем contentJSON в формат TipTap (type: 'doc'), если он не в правильном формате
          let tipTapContentJSON = draft.contentJSON
          
          // Если это уже формат TipTap (type: 'doc'), используем как есть
          if (tipTapContentJSON.type === 'doc' && Array.isArray(tipTapContentJSON.content)) {
            // Уже правильный формат
          } else {
            // Нужно преобразовать в формат TipTap
            try {
              // const { slateToProseMirror } = await import('@/lib/slate-to-prosemirror') // Removed - TipTap dependencies deleted
              // tipTapContentJSON = slateToProseMirror(draft.contentJSON)
              tipTapContentJSON = { type: 'doc', content: [] }; // Empty ProseMirror doc since TipTap is removed
              logger.debug('[CreateArticlePage] Using empty ProseMirror doc (TipTap removed)')
            } catch (e) {
              logger.warn('[CreateArticlePage] Failed to convert contentJSON to TipTap format:', e)
              // Если не удалось преобразовать, пробуем использовать как есть
            }
          }
          
          setContentJSON(tipTapContentJSON)
          // Конвертируем в HTML для отображения
          // const { slateToHtml } = await import('@/lib/slate-to-html') // Removed - TipTap dependencies deleted
          // const html = slateToHtml(draft.contentJSON)
          const html = '' // Empty HTML since slate-to-html is removed
          setContent(html)
        } else if (draft.content) {
          logger.debug('[CreateArticlePage] Converting content to normalized format')
          setContent(typeof draft.content === 'string' ? draft.content : '')
          // Устанавливаем contentJSON как null, редактор будет использовать HTML напрямую
          setContentJSON(null)
        } else {
          logger.debug('[CreateArticlePage] No content found, clearing fields')
          setContent('')
          setContentJSON(null)
        }
        
        setExcerpt(draft.excerpt ?? '')
        setTags(draft.tags ?? [])
        const nextDifficulty =
          draft.difficulty && ['beginner', 'intermediate', 'advanced'].includes(draft.difficulty)
            ? (draft.difficulty as typeof difficulty)
            : 'intermediate'
        setDifficulty(nextDifficulty)
        setExistingPreviewImageId(draft.previewImage || null)
        uploadedPreviewUrlRef.current = draft.previewImage || null // URL из черновика
        setOriginalImageUrl(null)
        setSelectedImageUrl(null)
        setCroppedImageBlob(null)
        setCroppedAreaPixels(null)
        if (draft.previewImage) {
          setCroppedImageUrl(draft.previewImage)
          croppedImageUrlRef.current = draft.previewImage
        }
        
        logger.debug('[CreateArticlePage] Draft fields populated successfully')
      } catch (error) {
        logger.error('[CreateArticlePage] Failed to load draft:', error)
        if (!cancelled) {
          toast.error(t('createArticle.unableToLoadDraft'))
        }
      } finally {
        if (!cancelled) {
          setIsLoadingDraft(false)
        }
      }
    }

    void loadDraft()

    return () => {
      cancelled = true
    }
  }, [draftIdFromQuery, toast, t])

  // Сброс draftId при создании новой статьи (без параметров draft/edit)
  useEffect(() => {
    const hasDraftParam = Boolean(draftIdFromQuery)
    const hasEditParam = Boolean(editArticleIdRef.current || articleToEdit?.id)
    const hasRecoverParam = searchParams.get('recover') === 'true'
    
    // Если нет параметров draft/edit и нет параметра recover, сбрасываем draftId для новой статьи
    if (!hasDraftParam && !hasEditParam && !hasRecoverParam) {
      // Сбрасываем draftId только если он был установлен (не null)
      if (draftId !== null) {
        logger.debug('[CreateArticlePage] Resetting draftId for new article')
        setDraftId(null)
      }
    }
  }, [draftIdFromQuery, searchParams, draftId])

  // На странице редактирования не восстанавливаем из localStorage (загружаем статью из БД)
  // Этот useEffect намеренно пустой для EditArticlePage

  useEffect(() => {
    originalImageUrlRef.current = originalImageUrl
  }, [originalImageUrl])

  useEffect(() => {
    selectedImageUrlRef.current = selectedImageUrl
  }, [selectedImageUrl])

  useEffect(() => {
    croppedImageUrlRef.current = croppedImageUrl
  }, [croppedImageUrl])

  // Функция для сохранения в localStorage (используется в beforeunload и при размонтировании)
  const saveToLocalStorage = useCallback(() => {
    try {
      // Получаем актуальные значения из state
      const currentTitle = title
      const currentBlocks = blocks
      const currentExcerpt = excerpt
      const currentTags = tags
      const currentDifficulty = difficulty
      const currentDraftId = draftId
      
      // Получаем JSON из редактора, если он доступен
      let currentContentJSON = contentJSON
      if (editorRef.current) {
        try {
          currentContentJSON = editorRef.current.getJSON()
        } catch (e) {
          logger.warn('[CreateArticlePage] Failed to get JSON from editor:', e)
        }
      }
      
      const hasBlockContent = currentBlocks.length > 0 && (currentBlocks.length > 1 || (currentBlocks[0]?.content && Array.isArray(currentBlocks[0].content) && currentBlocks[0].content.length > 0))
      const hasContent = currentTitle.trim() || (typeof currentContentJSON === 'string' ? currentContentJSON.trim() : false) || currentExcerpt.trim() || hasBlockContent
      if (!hasContent) {
        return
      }

      const previewImage = resolvePreviewUrl()
      
      const draftData = {
        title: currentTitle,
        excerpt: currentExcerpt,
        tags: currentTags,
        difficulty: currentDifficulty,
        previewImage: previewImage || undefined,
        contentHTML: currentContentJSON,
        contentJSON: currentContentJSON,
        contentBlocks: currentBlocks,
        draftId: currentDraftId,
        savedAt: new Date().toISOString(),
      }
      
      const localStorageKey = `draft_${currentDraftId || 'new'}`
      localStorage.setItem(localStorageKey, JSON.stringify(draftData))
      logger.debug('[CreateArticlePage] Saved draft to localStorage:', { key: localStorageKey, hasContent: true })
    } catch (error) {
      logger.warn('[CreateArticlePage] Failed to save draft to localStorage:', error)
    }
  }, [title, content, excerpt, tags, difficulty, draftId, contentJSON, resolvePreviewUrl])

  // На странице редактирования не отслеживаем навигацию (это только для /create)

  // Автосохранение перед закрытием страницы и при потере фокуса
  useEffect(() => {
    const handleBeforeUnload = () => {
      // Синхронное сохранение перед закрытием
      saveToLocalStorage()
    }

    const handleVisibilityChange = () => {
      // Сохраняем при скрытии страницы (переключение вкладок, минимизация и т.д.)
      if (document.hidden) {
        saveToLocalStorage()
      }
    }

    const handlePageHide = () => {
      // Сохраняем при скрытии страницы (навигация, закрытие вкладки)
      saveToLocalStorage()
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pagehide', handlePageHide)
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pagehide', handlePageHide)
    }
  }, [saveToLocalStorage])

  // Сохранение при размонтировании компонента (выход со страницы)
  // ВАЖНО: Этот useEffect должен быть последним, чтобы сохранить все актуальные данные
  useEffect(() => {
    return () => {
      // Устанавливаем флаг размонтирования, чтобы предотвратить создание новых черновиков
      isUnmountingRef.current = true

      // После успешной публикации — только очищаем localStorage, не пишем черновик
      if (publishedSuccessfullyRef.current) {
        try {
          Object.keys(localStorage).filter(k => k.startsWith('draft_')).forEach(k => localStorage.removeItem(k))
          localStorage.removeItem('draft_pending_recovery')
          logger.debug('[EditArticlePage] Cleared draft localStorage on unmount (published successfully)')
        } catch (e) {
          logger.warn('[EditArticlePage] Failed to clear localStorage on unmount after publish', e)
        }
        return
      }
      
      // Получаем актуальные значения напрямую из refs и state для надежного сохранения
      try {
        const currentTitle = title
        const currentBlocks = blocks
        const currentExcerpt = excerpt
        const currentTags = tags
        const currentDifficulty = difficulty
        const currentDraftId = draftId
        
        // Получаем JSON из редактора
        let currentContentJSON = contentJSON
        if (editorRef.current) {
          try {
            currentContentJSON = editorRef.current.getJSON()
          } catch (e) {
            // Игнорируем ошибки при размонтировании
          }
        }
        
        const hasBlockContent = currentBlocks.length > 0 && (currentBlocks.length > 1 || (currentBlocks[0]?.content && Array.isArray(currentBlocks[0].content) && currentBlocks[0].content.length > 0))
        const hasContent = currentTitle.trim() || (typeof currentContentJSON === 'string' ? currentContentJSON.trim() : false) || currentExcerpt.trim() || hasBlockContent
        if (hasContent) {
          const previewImage = resolvePreviewUrl()
          const localStorageKey = `draft_${currentDraftId || 'new'}`
          const draftData = {
            title: currentTitle,
            excerpt: currentExcerpt,
            tags: currentTags,
            difficulty: currentDifficulty,
            previewImage: previewImage || undefined,
            contentHTML: currentContentJSON,
            contentJSON: currentContentJSON,
            contentBlocks: currentBlocks,
            draftId: currentDraftId,
            savedAt: new Date().toISOString(),
          }
          // Синхронное сохранение в localStorage для надежности
          localStorage.setItem(localStorageKey, JSON.stringify(draftData))
          logger.debug('[CreateArticlePage] Saved draft to localStorage on unmount:', { 
            key: localStorageKey, 
            hasContent: true,
            pathname: window.location.pathname
          })
        }
      } catch (error) {
        logger.warn('[CreateArticlePage] Failed to save draft to localStorage on unmount:', error)
      }
      
      // Также пытаемся сохранить на бэкенд асинхронно (не блокируем размонтирование)
      // ВАЖНО: Используем ТОЛЬКО updateDraft, НЕ createDraft, чтобы не создавать дубликаты
      if (user && draftId) {
        // Используем navigator.sendBeacon или fetch с keepalive для надежного сохранения
        try {
          // Получаем актуальные значения из refs (они могут быть более актуальными)
          const currentTitle = title
          const currentBlocks = blocks
          const currentExcerpt = excerpt
          const currentTags = tags
          const currentDifficulty = difficulty
          
          // Получаем JSON из редактора
          let currentContentJSON = contentJSON
          if (editorRef.current) {
            try {
              currentContentJSON = editorRef.current.getJSON()
            } catch (e) {
              // Игнорируем ошибки при размонтировании
            }
          }
          
          const hasBlockContent = currentBlocks.length > 0 && (currentBlocks.length > 1 || (currentBlocks[0]?.content && Array.isArray(currentBlocks[0].content) && currentBlocks[0].content.length > 0))
          const hasContent = currentTitle.trim() || (typeof currentContentJSON === 'string' ? currentContentJSON.trim() : false) || currentExcerpt.trim() || hasBlockContent
          if (!hasContent) {
            return
          }

          const mapDifficultyToBackend = (diff: 'beginner' | 'intermediate' | 'advanced'): 'easy' | 'medium' | 'hard' => {
            const mapping: Record<'beginner' | 'intermediate' | 'advanced', 'easy' | 'medium' | 'hard'> = {
              beginner: 'easy',
              intermediate: 'medium',
              advanced: 'hard',
            };
            return mapping[diff] || 'medium';
          };

          const draftTitle = currentTitle.trim() || t('createArticle.untitledDraft');
          const finalDraftTitle = draftTitle.length < 10 ? draftTitle.padEnd(10, ' ') : draftTitle;
          
          const contentPayload = {
            format: 'blocknote',
            blocks: currentBlocks
          }

          const draftData: any = {
            title: finalDraftTitle,
            content: contentPayload,
            excerpt: currentExcerpt.trim() || ' ',
            tags: currentTags,
            difficulty: mapDifficultyToBackend(currentDifficulty),
          }

          const previewImage = resolvePreviewUrl()
          if (previewImage) {
            draftData.previewImage = previewImage
            draftData.preview_image = previewImage
          }

          // Пытаемся сохранить на бэкенд (не блокируем размонтирование)
          // ВАЖНО: Используем ТОЛЬКО updateDraft, НЕ createDraft, чтобы не создавать дубликаты
          // Используем setTimeout чтобы не блокировать размонтирование
          setTimeout(() => {
            updateDraft(draftId, draftData).catch((error) => {
              // НЕ создаем новый черновик при ошибке - просто логируем
              // Это предотвращает создание множественных копий
              logger.warn('[CreateArticlePage] Failed to save draft on unmount:', error)
            })
          }, 0)
        } catch (error) {
          logger.warn('[CreateArticlePage] Error preparing draft save on unmount:', error)
        }
      }
    }
  }, [user, draftId, title, content, excerpt, tags, difficulty, contentJSON, saveToLocalStorage, resolvePreviewUrl, t])

  useEffect(() => {
    return () => {
      const originalUrl = originalImageUrlRef.current
      const selectedUrl = selectedImageUrlRef.current
      const croppedUrl = croppedImageUrlRef.current

      if (selectedUrl && selectedUrl.startsWith('blob:')) {
        URL.revokeObjectURL(selectedUrl)
      }
      if (originalUrl && originalUrl !== selectedUrl && originalUrl.startsWith('blob:')) {
        URL.revokeObjectURL(originalUrl)
      }
      if (
        croppedUrl &&
        croppedUrl !== originalUrl &&
        croppedUrl !== selectedUrl &&
        croppedUrl.startsWith('blob:')
      ) {
        URL.revokeObjectURL(croppedUrl)
      }
    }
  }, [])

  const handlePublish = async () => {
    logger.debug('[CreateArticlePage] handlePublish called')
    
    const currentUser = useAuthStore.getState().user

    if (!currentUser) {
      logger.warn('[CreateArticlePage] Publish attempted without user')
      toast.error(t('createArticle.authRequired'))
      navigate('/auth')
      return
    }

    const hasTitle = Boolean(title.trim())
    const plainText = getPlainTextFromBlocks(blocks)
    const hasBody = plainText.length > 0

    logger.debug('[CreateArticlePage] Validation check:', {
      hasTitle,
      hasBody,
      titleLength: title.trim().length,
      contentLength: plainText.length,
    })

    if (!hasTitle) {
      logger.warn('[CreateArticlePage] Validation failed: missing title')
      toast.error(t('createArticle.titleRequired') || 'Title required')
      return
    }

    if (!hasBody) {
      logger.warn('[CreateArticlePage] Validation failed: missing content')
      toast.error(t('createArticle.contentRequired') || 'Content required')
      return
    }

    if (plainText.length > CONTENT_MAX_LENGTH) {
      toast.error(t('createArticle.contentTooLong') || 'Content too long')
      return
    }

    logger.debug('[CreateArticlePage] Starting publish process')
    setIsPublishing(true)

    try {
      logger.debug('[CreateArticlePage] Step 1: Uploading preview image...')
      let previewImageUrl: string | null = null

      try {
        previewImageUrl = await uploadPreviewImageAsset()
        logger.debug('[CreateArticlePage] Preview image uploaded:', { url: previewImageUrl })
      } catch (error) {
        logger.error('[CreateArticlePage] Preview upload failed, using existing or continuing without:', error)
        // Используем existingPreviewImageId если есть, иначе продолжаем без изображения
        previewImageUrl = resolvePreviewUrl()
        if (!previewImageUrl) {
        toast.error(t('createArticle.imageUploadFailed'))
          // НЕ прерываем публикацию - продолжаем без изображения
        } else {
          logger.debug('[CreateArticlePage] Using existing preview image:', { url: previewImageUrl })
        }
      }

      // BlockNote uses state 'blocks'
      logger.debug('[CreateArticlePage] Step 2: Using blocks from state...')
      
      // BlockNote check
      if (blocks.length === 0) {
        logger.error('[CreateArticlePage] No blocks content')
          toast.error(t('createArticle.editorNotReady'))
        setIsPublishing(false)
        return
      }


      // Функция для преобразования difficulty из frontend в backend формат
      const mapDifficultyToBackend = (diff: 'beginner' | 'intermediate' | 'advanced'): 'easy' | 'medium' | 'hard' => {
        const mapping: Record<'beginner' | 'intermediate' | 'advanced', 'easy' | 'medium' | 'hard'> = {
          beginner: 'easy',
          intermediate: 'medium',
          advanced: 'hard',
        };
        return mapping[diff] || 'medium';
      };

      const contentPayload = {
        format: 'blocknote',
        blocks: blocks
      }

      const articleData: any = {
        title: title.trim(),
        content: contentPayload,
        tags,
        difficulty: mapDifficultyToBackend(difficulty),
        publicationType,
        hubIds: selectedHubIds,
      }

      // Всегда передаём previewImage (включая null для удаления баннера)
      articleData.previewImage = previewImageUrl
      articleData.preview_image = previewImageUrl // snake_case для бэка

      logger.debug('[CreateArticlePage] Article data prepared:', {
        title: articleData.title,
        contentLength: blocks.length,
        tags: articleData.tags,
        difficulty: articleData.difficulty,
        previewImage: articleData.previewImage,
        hasPreviewImage: !!articleData.previewImage,
        previewImageUrl: previewImageUrl,
        existingPreviewImageId: existingPreviewImageId,
      })

      let publishedArticle
      let wasUpdated = false

      // Жёстко: если есть edit-id, только обновляем существующую запись (не создаём новую)
      const editingTargetId =
        editArticleIdRef.current ||
        (articleToEdit?.id ? String(articleToEdit.id) : null) ||
        editArticleId ||
        id ||
        null

      const isEditMode = Boolean(editingTargetId)

      if (isEditMode) {
        if (!editingTargetId) {
          toast.error(t('createArticle.articleNotFound') || 'Article not found', {
            description: t('createArticle.articleNotFoundDescription') || 'The article you are trying to edit does not exist',
          })
          setIsPublishing(false)
          return
        }

        publishedArticle = await updateArticle(editingTargetId, {
                ...articleData,
          publishedAt: articleToEdit?.publishedAt || null,
              })
        wasUpdated = true
      } else if (draftId) {
        // Обновляем по draftId (обратная совместимость)
        publishedArticle = await updateArticle(String(draftId), {
                ...articleData,
                publishedAt: null,
        })
        wasUpdated = true
      } else {
        // Создаем новую статью
        publishedArticle = await createArticle({
            ...articleData,
            publishedAt: null,
          })
      }
      
      // После успешной публикации инвалидируем кэш списка и трендовых статей,
      // чтобы на HomePage новые статьи появились сразу, без жесткого перезагруза.
      queryClient.removeQueries({ queryKey: ['articles'] })
      queryClient.removeQueries({ queryKey: ['trending-articles'] })
      queryClient.removeQueries({ queryKey: ['for-you'] })
      // Удаляем из персистентного кеша, чтобы при перезагрузке не восстанавливались устаревшие данные
      removeFromPersistentCache('articles', 'trending-articles', 'trending-articles-snapshot', 'for-you')
      // Сбрасываем кэш страницы статьи, чтобы при переходе на /article/:id подтянулась новая версия
      queryClient.removeQueries({ queryKey: ['article', String(publishedArticle.id)] })

      registerActivity('publish_article')
      
      // id - это строковое представление числового Strapi id
      const articleId = publishedArticle.id

      // Не даём unmount-эффекту записать черновик в localStorage после успешной публикации
      publishedSuccessfullyRef.current = true
      userHasEditedRef.current = false
      
      logger.debug('[CreateArticlePage] Article published:', {
        id: publishedArticle.id,
        articleId,
      })

      toast.success(wasUpdated
          ? t('createArticle.success.updated') || 'Article updated'
          : (publishedArticle.publishedAt
            ? t('createArticle.articlePublished')
            : t('createArticle.articleSentToReview')))
      resetPreviewImage()
      setTitle('')
      setContent('')
      setExcerpt('')
      setTags([])
      setTagInput('')
      setDifficulty('intermediate')
      setDraftId(null)
      setExistingPreviewImageId(null)

      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('draft')
      setSearchParams(nextParams, { replace: true })
      loadedDraftIdRef.current = null

      // Небольшая задержка перед навигацией, чтобы дать время базе данных синхронизироваться
      // Это особенно важно для только что созданных статей
      await new Promise(resolve => setTimeout(resolve, 200))

      // Очищаем localStorage после задержки; replace — чтобы Back с статьи вёл на ленту, а не в редактор
      try {
        Object.keys(localStorage).filter(k => k.startsWith('draft_')).forEach(k => localStorage.removeItem(k))
        localStorage.removeItem('draft_pending_recovery')
        logger.debug('[EditArticlePage] Cleared draft localStorage after publish')
      } catch (e) {
        logger.warn('[EditArticlePage] Failed to clear localStorage after publish:', e)
      }
      
      navigate(`${communityBase}/articles/${articleId}`, { replace: true })
    } catch (error: unknown) {
      // Логируем полную информацию об ошибке
      logger.error('[CreateArticlePage] Failed to publish article:', {
        error,
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        errorType: typeof error,
        errorKeys: error && typeof error === 'object' ? Object.keys(error) : [],
        response: (error as any)?.response,
        responseData: (error as any)?.response?.data,
        responseErrors: (error as any)?.response?.errors,
      });
      
      // Извлекаем сообщение об ошибке из ответа API
      let message: string | undefined = undefined
      if (error && typeof error === 'object' && 'response' in error) {
        const response = (error as any).response
        if (response?.errors && Array.isArray(response.errors) && response.errors.length > 0) {
          // Ошибки API
          message = response.errors.map((e: any) => e.message).join(', ')
        } else if (response?.data?.error?.message) {
          message = response.data.error.message
        } else if (response?.data?.message) {
          message = response.data.message
        }
      }
      
      if (!message && error instanceof Error) {
        message = error.message
      }
      
      if (!message) {
        message = t('createArticle.publicationFailedDescription')
      }
      if (message && (message.includes('3 hubs') || message.includes('Max 3 hubs'))) {
        message = t('createArticle.maxHubsExceeded')
      }
      toast.error(message || t('createArticle.publicationFailed'))
    } finally {
      setIsPublishing(false)
    }
  }

  const bodyCharCount = getPlainTextFromBlocks(blocks).length

  const steps = [
    { id: 0, label: t('createArticle.steps.content'), icon: FileText, description: t('createArticle.steps.contentDescription') },
    { id: 1, label: t('createArticle.steps.previewAndDescription'), icon: Image, description: t('createArticle.steps.previewAndDescriptionDescription') },
    { id: 2, label: t('createArticle.steps.tagsAndRules'), icon: Image, description: t('createArticle.steps.tagsAndRulesDescription') },
  ]

  const handleNext = () => {
    if (currentStep === 0) {
      if (bodyCharCount > CONTENT_MAX_LENGTH) {
        toast.error(t('createArticle.contentTooLong') || 'Content too long', {
          description: t('createArticle.contentTooLongDescription', { max: CONTENT_MAX_LENGTH }) || `Maximum ${CONTENT_MAX_LENGTH.toLocaleString()} characters allowed`,
        })
        return
      }
    }
    if (currentStep < steps.length - 1) {
      const nextStep = currentStep + 1
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        next.set('step', String(nextStep))
        return next
      })
    }
  }

  const handlePrevious = () => {
    if (currentStep > 0) {
      const prevStep = currentStep - 1
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        next.set('step', String(prevStep))
        return next
      })
    }
  }

  return (
    <div className="min-h-full bg-background flex flex-col">
      {/* Контент с padding */}
      <div className={cn(
        "flex-1 flex flex-col min-h-0 container pt-4 sm:pt-6 px-4 sm:px-6 pb-0"
      )}>
        <div className="flex-1 min-h-0 flex flex-col w-full">
          <div className="flex-1 min-h-[50vh] transition-all duration-300 ease-in-out pb-24 sm:pb-20">
            {currentStep === 0 && ((isLoadingArticle || (editArticleId && !articleToEdit)) ? (
              <div className="flex items-center justify-center py-20 text-muted-foreground">
                <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full mr-3" />
                {t('createArticle.loadingArticle') || 'Загрузка статьи...'}
              </div>
            ) : (
              <CreateArticleStepContent
                key={editArticleId || 'new'}
                blocks={blocks}
                onBlocksChange={(newBlocks) => {
                  setBlocks(newBlocks as Block[])
                  publishedSuccessfullyRef.current = false
                  userHasEditedRef.current = true
                }}
                title={title}
                onTitleChange={(v) => {
                  setTitle(v.slice(0, TITLE_MAX_LENGTH))
                  userHasEditedRef.current = true
                }}
                onUploadMedia={handleUpload}
                onMarkEdited={() => { userHasEditedRef.current = true }}
                getWelcomeBlocks={getWelcomeBlocks as (t: (key: string) => string) => Block[]}
                t={t}
              />
            ))}
            {currentStep === 1 && (
              <CreateArticleStepMeta
                title={title}
                onTitleChange={(v) => { setTitle(v); userHasEditedRef.current = true }}
                excerpt={excerpt}
                onExcerptChange={(v) => { setExcerpt(v); userHasEditedRef.current = true }}
                isTitleFocused={isTitleFocused}
                onTitleFocusChange={setIsTitleFocused}
                isExcerptFocused={isExcerptFocused}
                onExcerptFocusChange={setIsExcerptFocused}
                excerptTextareaRef={excerptTextareaRef}
                onAdjustTextareaHeight={adjustTextareaHeight}
                croppedImageUrl={croppedImageUrl}
                fileInputRef={fileInputRef}
                onImageSelection={handleImageSelection}
                onAdjustCrop={handleAdjustCrop}
                onResetPreviewImage={resetPreviewImage}
                onOpenExternalImageDialog={() => setIsExternalImageDialogOpen(true)}
                originalImageUrl={originalImageUrl}
                uploadPreviewEnabled={UPLOAD_PREVIEW_ENABLED}
                t={t}
              />
            )}
            {currentStep === 2 && (
              <CreateArticleStepPreview
                tags={tags}
                tagInput={tagInput}
                onTagInputChange={setTagInput}
                onAddTag={handleAddTag}
                onRemoveTag={handleRemoveTag}
                difficulty={difficulty}
                onDifficultyChange={setDifficulty}
                publicationType={publicationType}
                onPublicationTypeChange={setPublicationType}
                selectedHubIds={selectedHubIds}
                onHubIdsChange={setSelectedHubIds}
                agreedToTerms={agreedToTerms}
                onAgreedToTermsChange={setAgreedToTerms}
                t={t}
              />
            )}
          </div>

          {/* Счётчик символов контента — над панелью кнопок (только для шага 0) */}
          {currentStep === 0 && (
            <p
              className={cn(
                "text-xs tabular-nums text-right shrink-0 pt-1",
                bodyCharCount > CONTENT_MAX_LENGTH
                  ? "text-destructive"
                  : "text-muted-foreground"
              )}
              aria-live="polite"
            >
              {bodyCharCount.toLocaleString()} / {CONTENT_MAX_LENGTH.toLocaleString()}
            </p>
          )}
        </div>
      </div>

      {/* Статичная панель: полная ширина, прижата к низу */}
      <StickyFormBar
        visible={stickyBarVisible}
        aria-hidden={isMobile && !stickyBarVisible}
      >
              <Button
                variant="outline"
                onClick={handleSaveDraft}
                className="min-h-[44px] min-w-0 gap-1.5 text-sm sm:h-10 sm:gap-2"
              disabled={isSavingDraft || isPublishing || isLoadingDraft || bodyCharCount > CONTENT_MAX_LENGTH}
              >
                <FloppyDisk size={14} className="shrink-0 sm:w-4 sm:h-4" />
                <span className="min-w-0 truncate">
                  {isSavingDraft ? t('settings.profile.saving') : t('draftRecovery.saveToDraft')}
                </span>
              </Button>
              {currentStep > 0 ? (
                <div className="flex min-w-0 flex-nowrap gap-2">
                  <Button
                    variant="outline"
                    onClick={handlePrevious}
                    aria-label={t('createArticle.previous')}
                    className="min-h-[44px] min-w-0 flex-1 justify-center gap-1.5 text-sm sm:gap-2 sm:h-10"
                  >
                    <CaretLeft size={16} className="shrink-0" />
                    <span className="hidden min-w-0 truncate sm:inline">{t('createArticle.previous')}</span>
                  </Button>
                  {currentStep === steps.length - 1 ? (
                    <Button
                      onClick={handlePublish}
                    disabled={isPublishing || isSavingDraft || isLoadingDraft || bodyCharCount > CONTENT_MAX_LENGTH || !agreedToTerms}
                      aria-label={isPublishing ? t('createArticle.publishing') : t('createArticle.publish')}
                      className="min-h-[44px] min-w-0 flex-1 justify-center gap-1.5 text-sm sm:gap-2 sm:h-10"
                    >
                      <Eye size={14} className="shrink-0 sm:w-4 sm:h-4" />
                      <span className="hidden min-w-0 truncate sm:inline">{isPublishing ? t('createArticle.publishing') : t('createArticle.publish')}</span>
                    </Button>
                  ) : (
                    <Button
                      onClick={handleNext}
                    disabled={bodyCharCount > CONTENT_MAX_LENGTH}
                      aria-label={t('createArticle.next')}
                      className="min-h-[44px] min-w-0 flex-1 justify-center gap-1.5 text-sm sm:gap-2 sm:h-10"
                    >
                      <span className="hidden min-w-0 truncate sm:inline">{t('createArticle.next')}</span>
                      <CaretRight size={14} className="shrink-0 sm:w-4 sm:h-4" />
                    </Button>
                  )}
                </div>
              ) : currentStep === steps.length - 1 ? (
                <Button
                  onClick={handlePublish}
                  disabled={isPublishing || isSavingDraft || isLoadingDraft || bodyCharCount > CONTENT_MAX_LENGTH || !agreedToTerms}
                  aria-label={isPublishing ? t('createArticle.publishing') : t('createArticle.publish')}
                  className="min-h-[44px] min-w-0 flex-1 justify-center gap-1.5 text-sm sm:gap-2 sm:h-10"
                >
                  <Eye size={14} className="shrink-0 sm:w-4 sm:h-4" />
                  <span className="min-w-0 truncate">{isPublishing ? t('createArticle.publishing') : t('createArticle.publish')}</span>
                </Button>
              ) : (
                <Button
                  onClick={handleNext}
                  disabled={bodyCharCount > CONTENT_MAX_LENGTH}
                  aria-label={t('createArticle.next')}
                  className="min-h-[44px] min-w-0 flex-1 justify-center gap-1.5 text-sm sm:gap-2 sm:h-10"
                >
                  <span className="min-w-0 truncate">{t('createArticle.next')}</span>
                  <CaretRight size={14} className="shrink-0 sm:w-4 sm:h-4" />
                </Button>
              )}
      </StickyFormBar>

      {/* Диалог внешнего изображения */}
      <Dialog open={isExternalImageDialogOpen} onOpenChange={setIsExternalImageDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('createArticle.externalImageTitle') || 'Use external image URL'}</DialogTitle>
            <DialogDescription>
              {t('createArticle.externalImageDescription') ||
                'Paste a direct image link (https) from a trusted host.'}
              {!UPLOAD_PREVIEW_ENABLED && (
                <div className="mt-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                  {t('createArticle.uploadDisabledNotice') || 'Direct uploads are temporarily disabled. Use an external image URL.'}
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 sm:space-y-4">
            <div className="space-y-1">
              <Label htmlFor="external-image-url">{t('createArticle.externalImageLabel') || 'Image URL'}</Label>
              <Input
                id="external-image-url"
                placeholder="https://example.com/image.jpg"
                value={externalImageUrl}
                onChange={(e) => setExternalImageUrl(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                {t('createArticle.externalImagePresets') || 'Popular hosts:'}
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  'https://i.imgur.com/example.jpg',
                  'https://res.cloudinary.com/<cloud>/image/upload/v123/sample.jpg',
                  'https://images.unsplash.com/photo-123?w=1200',
                  'https://your-supabase-project.supabase.co/storage/v1/object/public/bucket/path.jpg',
                ].map((url) => (
                  <Button
                    key={url}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-[11px] sm:text-xs"
                    onClick={() => setExternalImageUrl(url)}
                  >
                    {url.replace(/^https?:\/\//, '')}
                  </Button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIsExternalImageDialogOpen(false)}>
              {t('common.cancel') || 'Cancel'}
            </Button>
            <Button onClick={applyExternalImageUrl}>{t('common.apply') || 'Apply'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Модальное окно при выходе с несохранёнными изменениями */}
      {(() => {
        const handleOpenChange = (open: boolean) => {
          if (!open) handleExitContinue()
        }
        const exitDialogContent = (
          <div className="flex flex-col h-full overflow-hidden flex-1 min-h-0">
            <div className="flex items-center justify-between gap-3 p-4 border-b shrink-0">
              <h2 className="text-lg font-semibold truncate min-w-0 pr-2" id="exit-unsaved-title">{t('createArticle.unsavedChangesTitle') || 'Unsaved changes'}</h2>
              <button
                type="button"
                onClick={() => { setShowExitDialog(false); handleExitContinue() }}
                className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-surface-hover transition-colors shrink-0"
                aria-label={t('common.close')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 min-h-0 min-w-0">
              <div className="text-sm text-muted-foreground space-y-3" role="region" aria-label={t('createArticle.unsavedChangesTitle')}>
                <p>{t('createArticle.unsavedChangesWarning')}</p>
                {title && (
                  <div className="flex items-center gap-2 sm:gap-3 text-sm bg-muted/30 p-3 rounded-lg border border-border/50 min-w-0">
                    <FileText className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    <p className="font-medium text-foreground truncate min-w-0">{title}</p>
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-row gap-2 px-6 py-4 border-t shrink-0 min-w-0 overflow-hidden w-full [&>button]:flex-1 [&>button]:min-h-10 [&>button]:min-w-0 [&>button]:overflow-hidden [&>button]:justify-center">
              <Button variant="destructive" onClick={handleExitDiscard}>
                <span className="truncate min-w-0 max-w-full block">{t('common.discardChanges') || 'Discard changes'}</span>
              </Button>
              <Button variant="default" onClick={() => setShowExitDialog(false)}>
                <span className="truncate min-w-0 max-w-full block">{t('createArticle.keepEditing') || 'Keep editing'}</span>
              </Button>
            </div>
          </div>
        )
        if (isMobile) {
          return (
            <Drawer open={showExitDialog} onOpenChange={handleOpenChange} direction="bottom">
              <Drawer.Content className="h-auto max-h-[92dvh] flex flex-col p-0 gap-0" hideCloseButton showHandle aria-describedby="exit-unsaved-description" aria-labelledby="exit-unsaved-title">
                {exitDialogContent}
              </Drawer.Content>
            </Drawer>
          )
        }
        return (
          <Dialog open={showExitDialog} onOpenChange={handleOpenChange}>
            <DialogContent
              className="max-w-[min(480px,calc(100vw-2rem))] w-[min(100%,calc(100vw-2rem))] p-0 gap-0 overflow-hidden flex flex-col max-h-[90vh] rounded-[var(--radius-md)] sm:rounded-[var(--radius-lg)]"
              aria-describedby="exit-unsaved-description"
              hideCloseButton
            >
              <DialogTitle className="sr-only" id="exit-unsaved-title">{t('createArticle.unsavedChangesTitle')}</DialogTitle>
              <DialogDescription id="exit-unsaved-description" className="sr-only">{t('createArticle.unsavedChangesWarning')}</DialogDescription>
              {exitDialogContent}
            </DialogContent>
          </Dialog>
        )
      })()}

      <CropPreviewDialog
        open={isCropDialogOpen}
        onOpenChange={setIsCropDialogOpen}
        imageUrl={effectiveImageUrl ?? null}
        crop={crop}
        zoom={zoom}
        onCropChange={setCrop}
        onZoomChange={setZoom}
        onCropComplete={onCropComplete}
        isProcessing={isProcessingImage}
        hasCroppedArea={croppedAreaPixels !== null}
        onConfirm={handleConfirmCrop}
        onCancel={handleCancelCrop}
      />
    </div>
  )
}

